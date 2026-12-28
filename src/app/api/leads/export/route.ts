import { z } from "zod";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { LEAD_SOURCE_LABEL } from "@/lib/crmConstants";
import { serializeLead } from "@/lib/crmSerializers";
import { leadSourceEnum, leadStageEnum } from "@/lib/crmValidation";
import { filterLeads } from "@/lib/leadFilters";
import { prisma } from "@/lib/prisma";

const exportQuery = z.strictObject({
  search: z.string().trim().max(500).optional(),
  stage: leadStageEnum.or(z.literal("ALL")).optional(),
  source: leadSourceEnum.or(z.literal("ALL")).optional(),
  assignedToId: z.string().trim().regex(/^[a-zA-Z0-9_-]{1,128}$/).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  followup: z.enum(["ALL", "OVERDUE", "TODAY", "UPCOMING", "PENDING", "NONE"]).optional(),
}).refine(({ from, to }) => !from || !to || from <= to, {
  message: "The end date must be on or after the start date.",
});

const columns = [
  "ID", "Name", "Phone", "Email", "Destination", "Source", "Stage",
  "Assigned To", "Next Follow-up", "Created At",
];

function csvCell(value: string, phone = false): string {
  // Only the phone column may keep a leading plus, and only for phone syntax.
  const international = phone && /^\+[1-9]\d*(?:[ -]?\(\d+\))?(?:[ -]\d+)*$/.test(value)
    && /^\d{7,15}$/.test(value.replace(/\D/g, ""));
  const numericPhone = phone && /^(?:\d{11,}|0\d+)$/.test(value);
  const unsafe = /^[\t\r]|^\s*[=+@-]/.test(value);
  const prefix = numericPhone || (unsafe && !international) ? "'" : "";
  return `"${prefix}${value.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const params = new URL(request.url).searchParams;
  const parsed = exportQuery.safeParse(Object.fromEntries(params));
  if (!parsed.success || new Set(params.keys()).size !== params.size) {
    return Response.json({ error: "Invalid lead export filters." }, { status: 400 });
  }

  const { user } = auth;
  const leads = await prisma.lead.findMany({
    where: user.role === "ADMIN" ? {} : { assignedToUserId: user.id },
    include: { assignedTo: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  const accessible = leads.filter((lead) => canAccessLead(user, lead)).map((lead) => ({
    ...serializeLead(lead),
    assignedName: lead.assignedTo?.name ?? "Unassigned",
  }));

  const rows = [columns.map((column) => csvCell(column)).join(",")];
  for (const lead of filterLeads(accessible, parsed.data)) {
    rows.push([
      csvCell(lead.id),
      csvCell(lead.name),
      csvCell(lead.phone, true),
      csvCell(lead.email),
      csvCell(lead.destination),
      csvCell(LEAD_SOURCE_LABEL[lead.source]),
      csvCell(lead.status),
      csvCell(lead.assignedName),
      csvCell(lead.nextFollowupDate ?? ""),
      csvCell(lead.createdAt),
    ].join(","));
  }

  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
  return new Response("\uFEFF" + rows.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-export-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
