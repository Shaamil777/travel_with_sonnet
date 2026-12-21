import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmAdmin, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors, leadUpdateSchema } from "@/lib/crmValidation";
import {
  serializeActivity,
  serializeEnrollment,
  serializeLead,
  serializeWhatsAppMessage,
} from "@/lib/crmSerializers";
import { stopActiveEnrollmentsForLead } from "@/lib/dripHelpers";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      activities: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      whatsappMessages: {
        orderBy: { sentAt: "desc" },
      },
      enrollments: {
        include: {
          sequence: { include: { steps: { select: { id: true } } } },
        },
        orderBy: { enrollmentDate: "desc" },
        take: 1,
      },
    },
  });

  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json({ error: "Forbidden: lead is not assigned to you" }, { status: 403 });
  }

  const latestEnrollment = lead.enrollments[0]
    ? serializeEnrollment({ ...lead.enrollments[0], lead: { name: lead.name } })
    : null;

  return NextResponse.json({
    lead: serializeLead(lead),
    activities: lead.activities.map(serializeActivity),
    messages: lead.whatsappMessages.map((m) => serializeWhatsAppMessage(m)),
    enrollment: latestEnrollment,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  if (!canAccessLead(auth.user, existing)) {
    return NextResponse.json({ error: "Forbidden: lead is not assigned to you" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = leadUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // Only Admin can assign or reassign leads
  if (data.assignedToUserId !== undefined && auth.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only administrators can assign or reassign leads." },
      { status: 403 },
    );
  }

  let assignedStaffName: string | null = null;
  if (data.assignedToUserId) {
    const staff = await prisma.user.findUnique({
      where: { id: data.assignedToUserId },
      select: { id: true, name: true, status: true },
    });
    if (!staff || staff.status !== "ACTIVE") {
      return NextResponse.json({ error: "Selected staff member is not active." }, { status: 400 });
    }
    assignedStaffName = staff.name;
  }

  const updatePayload: Record<string, unknown> = {};
  const activityLogs: {
    leadId: string;
    userId: string;
    activityType: "EDITED" | "STATUS_CHANGED" | "ASSIGNED" | "FOLLOWUP_SET";
    description: string;
  }[] = [];

  let editedDetails = false;
  if (data.name !== undefined && data.name !== existing.name) {
    updatePayload.name = data.name;
    editedDetails = true;
  }
  if (data.phone !== undefined && data.phone !== existing.phone) {
    updatePayload.phone = data.phone;
    editedDetails = true;
  }
  if (data.email !== undefined && data.email.toLowerCase() !== existing.email) {
    updatePayload.email = data.email.toLowerCase();
    editedDetails = true;
  }
  if (data.destination !== undefined && (data.destination || null) !== existing.destination) {
    updatePayload.destination = data.destination || null;
    editedDetails = true;
  }
  if (data.travelDates !== undefined && (data.travelDates || null) !== existing.travelDates) {
    updatePayload.travelDates = data.travelDates || null;
    editedDetails = true;
  }
  if (data.numTravelers !== undefined && data.numTravelers !== existing.numTravelers) {
    updatePayload.numTravelers = data.numTravelers;
    editedDetails = true;
  }
  if (
    data.additionalDetails !== undefined &&
    (data.additionalDetails || null) !== existing.additionalDetails
  ) {
    updatePayload.additionalDetails = data.additionalDetails || null;
    editedDetails = true;
  }

  if (editedDetails) {
    activityLogs.push({
      leadId: id,
      userId: auth.user.id,
      activityType: "EDITED",
      description: `Updated customer/travel details (${auth.user.name}).`,
    });
  }

  if (data.status !== undefined && data.status !== existing.status) {
    updatePayload.status = data.status;
    activityLogs.push({
      leadId: id,
      userId: auth.user.id,
      activityType: "STATUS_CHANGED",
      description: `Stage changed from ${existing.status} to ${data.status}.`,
    });
  }

  if (
    data.assignedToUserId !== undefined &&
    (data.assignedToUserId || null) !== existing.assignedToUserId
  ) {
    updatePayload.assignedToUserId = data.assignedToUserId || null;
    activityLogs.push({
      leadId: id,
      userId: auth.user.id,
      activityType: "ASSIGNED",
      description: assignedStaffName
        ? `Lead assigned to ${assignedStaffName}.`
        : "Lead unassigned.",
    });
  }

  if (data.nextFollowupDate !== undefined) {
    const nextDate = data.nextFollowupDate
      ? new Date(`${data.nextFollowupDate.slice(0, 10)}T00:00:00.000Z`)
      : null;
    updatePayload.nextFollowupDate = nextDate;
    activityLogs.push({
      leadId: id,
      userId: auth.user.id,
      activityType: "FOLLOWUP_SET",
      description: data.nextFollowupDate
        ? `Next follow-up scheduled for ${data.nextFollowupDate.slice(0, 10)}.`
        : "Follow-up date cleared.",
    });
  }

  if (data.isOptedOut !== undefined && data.isOptedOut !== existing.isOptedOut) {
    updatePayload.isOptedOut = data.isOptedOut;
    activityLogs.push({
      leadId: id,
      userId: auth.user.id,
      activityType: "EDITED",
      description: data.isOptedOut
        ? "WhatsApp opt-out enabled by CRM user."
        : "WhatsApp opt-out cleared by CRM user.",
    });
  }

  const updated = await prisma.lead.update({
    where: { id },
    data: updatePayload,
  });

  if (activityLogs.length > 0) {
    await prisma.leadActivity.createMany({ data: activityLogs });
  }

  // Auto-stop active drip enrollments on CONVERTED, LOST, or OPT_OUT
  let stoppedDrips = 0;
  if (data.status === "CONVERTED" || data.status === "LOST") {
    stoppedDrips += await stopActiveEnrollmentsForLead(id, data.status, auth.user.id);
  }
  if (data.isOptedOut === true) {
    stoppedDrips += await stopActiveEnrollmentsForLead(id, "OPT_OUT", auth.user.id);
  }

  const refreshedActivities = await prisma.leadActivity.findMany({
    where: { leadId: id },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const latestEnrollmentRaw = await prisma.sequenceEnrollment.findFirst({
    where: { leadId: id },
    include: { sequence: { include: { steps: { select: { id: true } } } } },
    orderBy: { enrollmentDate: "desc" },
  });

  revalidatePath("/crm");
  revalidatePath("/crm/leads");
  revalidatePath(`/crm/leads/${id}`);

  return NextResponse.json({
    lead: serializeLead(updated),
    activities: refreshedActivities.map(serializeActivity),
    enrollment: latestEnrollmentRaw
      ? serializeEnrollment({ ...latestEnrollmentRaw, lead: { name: updated.name } })
      : null,
    stoppedDrips,
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  await prisma.lead.delete({ where: { id } });
  revalidatePath("/crm");
  revalidatePath("/crm/leads");

  return NextResponse.json({ deleted: id });
}
