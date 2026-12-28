import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors, whatsappSendSchema } from "@/lib/crmValidation";
import { WHATSAPP_TEMPLATES } from "@/lib/crmConstants";
import { buildQuoteMessage, QUOTE_TEMPLATE } from "@/lib/quoteWhatsApp";
import { isQuoteExpired } from "@/lib/quotes";
import { sendAndLogWhatsAppTemplate } from "@/lib/whatsapp";
import { serializeActivity, serializeWhatsAppMessage } from "@/lib/crmSerializers";

export async function POST(req: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = whatsappSendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const { quoteId, templateName } = parsed.data;
  const isApprovedTemplate = quoteId
    ? templateName === QUOTE_TEMPLATE
    : WHATSAPP_TEMPLATES.some((t) => t.name === templateName);
  if (!isApprovedTemplate) {
    return NextResponse.json(
      { error: "Only pre-approved WhatsApp templates can be dispatched." },
      { status: 400 },
    );
  }

  const lead = await prisma.lead.findUnique({
    where: { id: parsed.data.leadId },
    select: {
      id: true,
      name: true,
      phone: true,
      destination: true,
      isOptedOut: true,
      assignedToUserId: true,
    },
  });

  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json(
      { error: "Forbidden: lead is not assigned to you." },
      { status: 403 },
    );
  }

  if (lead.isOptedOut) {
    return NextResponse.json(
      { error: "Blocked: customer has opted out of WhatsApp messaging." },
      { status: 400 },
    );
  }

  let quoteMessage;
  let quoteStatus;
  if (quoteId) {
    if (!lead.phone.trim()) {
      return NextResponse.json({ error: "Save a phone number for this lead first." }, { status: 400 });
    }
    const quote = await prisma.quote.findFirst({
      where: { id: quoteId, leadId: lead.id },
      select: {
        title: true, travelersCount: true, totalAmount: true,
        validUntil: true, token: true, status: true,
      },
    });
    if (!quote) return NextResponse.json({ error: "Quote not found for this lead." }, { status: 404 });
    if (isQuoteExpired(quote)) {
      return NextResponse.json({ error: "This quote has expired." }, { status: 410 });
    }
    quoteStatus = quote.status;
    quoteMessage = buildQuoteMessage(lead.name, quote, new URL(req.url).origin);
  }

  const { dispatch, message, activity } = await sendAndLogWhatsAppTemplate({
    lead,
    templateName,
    quoteMessage,
    sentByUserId: auth.user.id,
    sentByLabel: auth.user.name,
  });

  revalidatePath(`/crm/leads/${lead.id}`);
  revalidatePath("/crm");

  return NextResponse.json(
    {
      ok: dispatch.ok,
      mode: dispatch.mode,
      quoteStatus,
      message: serializeWhatsAppMessage(message, auth.user.name),
      activity: serializeActivity(activity),
    },
    { status: dispatch.ok ? 201 : 502 },
  );
}
