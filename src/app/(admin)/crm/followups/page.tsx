import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { WHATSAPP_TEMPLATES } from "@/lib/crmConstants";
import { FollowupsWorkspace, type FollowupLead, type FollowupMetrics } from "@/components/crm/followups/FollowupsWorkspace";

export const metadata: Metadata = { title: "Lead Follow-ups | CRM — Travel with Sonnet" };
export const instant = false;

function dayBounds(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export default async function CrmFollowupsPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login?next=/crm/followups");

  const { start, end } = dayBounds();
  const accessWhere = user.role === "ADMIN" ? {} : { assignedToUserId: user.id };
  const pendingWhere: Prisma.LeadWhereInput = {
    ...accessWhere,
    nextFollowupDate: { not: null as Date | null },
    status: { notIn: ["CONVERTED", "LOST"] },
    isOptedOut: false,
  };
  const [leads, overdue, dueToday, activeDrips, statuses, totalMessages] = await Promise.all([
    prisma.lead.findMany({
      where: pendingWhere,
      select: {
        id: true, name: true, destination: true, status: true, assignedToUserId: true,
        nextFollowupDate: true, whatsappMessages: { orderBy: { sentAt: "desc" }, take: 1, select: { deliveryStatus: true } },
      },
      orderBy: { nextFollowupDate: "asc" },
    }),
    prisma.lead.count({ where: { ...pendingWhere, nextFollowupDate: { lt: start } } }),
    prisma.lead.count({ where: { ...pendingWhere, nextFollowupDate: { gte: start, lt: end } } }),
    prisma.sequenceEnrollment.count({ where: { status: "ACTIVE", lead: accessWhere } }),
    prisma.whatsAppMessage.groupBy({ by: ["deliveryStatus"], _count: { _all: true } }),
    prisma.whatsAppMessage.count(),
  ]);
  const counts = Object.fromEntries(statuses.map((item) => [item.deliveryStatus, item._count._all]));
  const delivered = (counts.DELIVERED ?? 0) + (counts.READ ?? 0);
  const metrics: FollowupMetrics = {
    overdue,
    dueToday,
    activeDrips,
    deliveryRate: totalMessages ? Math.round((delivered / totalMessages) * 1000) / 10 : 0,
    readRate: delivered ? Math.round(((counts.READ ?? 0) / delivered) * 1000) / 10 : 0,
  };
  const initialLeads: FollowupLead[] = leads.map((lead) => ({
    id: lead.id,
    name: lead.name,
    destination: lead.destination,
    status: lead.status,
    assignedToUserId: lead.assignedToUserId,
    nextFollowupDate: lead.nextFollowupDate?.toISOString().slice(0, 10) ?? null,
    lastWhatsAppStatus: lead.whatsappMessages[0]?.deliveryStatus ?? null,
  }));

  return (
    <FollowupsWorkspace
      userRole={user.role}
      initialLeads={initialLeads}
      initialMetrics={metrics}
      initialEnabled={process.env.FOLLOWUP_AUTOMATION_ENABLED === "true"}
      initialTemplateName={WHATSAPP_TEMPLATES.some((item) => item.name === process.env.FOLLOWUP_TEMPLATE_NAME)
        ? process.env.FOLLOWUP_TEMPLATE_NAME!
        : "itinerary_assistance_v1"}
    />
  );
}
