import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { renderTemplatePreview, WHATSAPP_TEMPLATES } from "@/lib/crmConstants";
import { sendAndLogWhatsAppTemplate } from "@/lib/whatsapp";

function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return (
    req.headers.get("x-cron-secret") === secret ||
    req.headers.get("authorization") === `Bearer ${secret}`
  );
}

function utcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export async function POST(req: Request) {
  const cron = isAuthorizedCron(req);
  let actorId: string | null = null;
  if (!cron) {
    const auth = await requireCrmAdmin();
    if (!auth.authorized) return auth.response;
    actorId = auth.user.id;
  }

  const body = (await req.json().catch(() => ({}))) as {
    enabled?: boolean;
    templateName?: string;
  };
  const enabled = body.enabled ?? (process.env.FOLLOWUP_AUTOMATION_ENABLED === "true");
  if (!enabled) {
    return NextResponse.json({ ok: true, skipped: true, reason: "Automation is disabled.", sent: 0 });
  }

  const templateName = body.templateName ?? process.env.FOLLOWUP_TEMPLATE_NAME ?? "itinerary_assistance_v1";
  if (!WHATSAPP_TEMPLATES.some((template) => template.name === templateName)) {
    return NextResponse.json({ error: "Only configured WhatsApp templates can be used." }, { status: 400 });
  }

  const now = new Date();
  const today = utcDateKey(now);
  const leads = await prisma.lead.findMany({
    where: {
      nextFollowupDate: { lte: now },
      status: { notIn: ["CONVERTED", "LOST"] },
      isOptedOut: false,
      // Respect today's claims made by the previous runner before deployment.
      activities: { none: { id: { startsWith: "automated-followup-", endsWith: `-${today}` } } },
    },
    select: { id: true, name: true, phone: true, destination: true, isOptedOut: true },
    orderBy: { nextFollowupDate: "asc" },
    take: 500,
  });

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  for (const lead of leads) {
    const messageId = `automated-followup-${lead.id}-${today}`;
    try {
      // Claim once per lead/day on the message itself. Only the outcome belongs
      // in the timeline. Never mark an unconfirmed dispatch as sent.
      const claim = await prisma.whatsAppMessage.createMany({
        data: {
          id: messageId,
          leadId: lead.id,
          sentByUserId: actorId,
          templateName,
          messageContent: renderTemplatePreview(templateName, lead),
          deliveryStatus: "FAILED",
          failureReason: "Dispatch has not been confirmed.",
        },
        skipDuplicates: true,
      });
      if (!claim.count) {
        skipped++;
        continue;
      }

      const result = await sendAndLogWhatsAppTemplate({
        lead,
        templateName,
        sentByUserId: actorId,
        claimedMessageId: messageId,
        contextNote: "Automated follow-up",
      });
      if (result.dispatch.ok) sent++;
      else failed++;
    } catch {
      failed++;
    }
  }

  revalidatePath("/crm/followups");
  revalidatePath("/crm");
  return NextResponse.json({ ok: true, sent, skipped, failed, checked: leads.length });
}
