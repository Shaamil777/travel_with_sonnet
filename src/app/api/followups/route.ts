import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { WHATSAPP_TEMPLATES } from "@/lib/crmConstants";

function dayBounds(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

function dateOnly(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

export async function GET() {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { start, end } = dayBounds();
  const accessWhere = auth.user.role === "ADMIN" ? {} : { assignedToUserId: auth.user.id };
  const pendingWhere: Prisma.LeadWhereInput = {
    ...accessWhere,
    nextFollowupDate: { not: null as Date | null },
    status: { notIn: ["CONVERTED", "LOST"] },
    isOptedOut: false,
  };

  const [leads, overdue, dueToday, activeDrips, messageCounts, totalMessages] = await Promise.all([
    prisma.lead.findMany({
      where: pendingWhere,
      select: {
        id: true, name: true, destination: true, status: true, assignedToUserId: true,
        nextFollowupDate: true, isOptedOut: true,
        whatsappMessages: { orderBy: { sentAt: "desc" }, take: 1, select: { deliveryStatus: true } },
      },
      orderBy: { nextFollowupDate: "asc" },
    }),
    prisma.lead.count({
      where: { ...pendingWhere, nextFollowupDate: { lt: start } },
    }),
    prisma.lead.count({
      where: { ...pendingWhere, nextFollowupDate: { gte: start, lt: end } },
    }),
    prisma.sequenceEnrollment.count({
      where: {
        status: "ACTIVE",
        lead: accessWhere,
      },
    }),
    prisma.whatsAppMessage.groupBy({ by: ["deliveryStatus"], _count: { _all: true } }),
    prisma.whatsAppMessage.count(),
  ]);

  const counts = Object.fromEntries(messageCounts.map((item) => [item.deliveryStatus, item._count._all]));
  const delivered = (counts.DELIVERED ?? 0) + (counts.READ ?? 0);
  const deliveryRate = totalMessages ? Math.round((delivered / totalMessages) * 1000) / 10 : 0;
  const readRate = delivered ? Math.round(((counts.READ ?? 0) / delivered) * 1000) / 10 : 0;

  return NextResponse.json({
    leads: leads.filter((lead) => canAccessLead(auth.user, lead)).map((lead) => ({
      id: lead.id,
      name: lead.name,
      destination: lead.destination,
      status: lead.status,
      assignedToUserId: lead.assignedToUserId,
      nextFollowupDate: dateOnly(lead.nextFollowupDate),
      lastWhatsAppStatus: lead.whatsappMessages[0]?.deliveryStatus ?? null,
      optedOut: lead.isOptedOut,
    })),
    metrics: {
      overdue,
      dueToday,
      activeDrips,
      deliveryRate,
      readRate,
      failed: counts.FAILED ?? 0,
    },
    settings: {
      enabled: process.env.FOLLOWUP_AUTOMATION_ENABLED === "true",
      templateName:
        process.env.FOLLOWUP_TEMPLATE_NAME &&
        WHATSAPP_TEMPLATES.some((template) => template.name === process.env.FOLLOWUP_TEMPLATE_NAME)
          ? process.env.FOLLOWUP_TEMPLATE_NAME
          : "itinerary_assistance_v1",
    },
    templates: WHATSAPP_TEMPLATES,
  });
}
