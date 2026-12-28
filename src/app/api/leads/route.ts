import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors, manualLeadCreateSchema } from "@/lib/crmValidation";
import { serializeLead } from "@/lib/crmSerializers";
import { logLeadActivities } from "@/lib/leadActivity";
import { enrollLeadInPrimaryDrip } from "@/lib/dripHelpers";

export async function GET() {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const where = auth.user.role === "ADMIN" ? {} : { assignedToUserId: auth.user.id };

  const leads = await prisma.lead.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ leads: leads.map(serializeLead) });
}

export async function POST(req: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = manualLeadCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  // Staff-created manual leads are automatically assigned to that staff member
  const assignedToUserId =
    auth.user.role === "ADMIN" ? parsed.data.assignedToUserId : auth.user.id;

  let assignedStaffName: string | null = null;
  if (assignedToUserId) {
    const staff = await prisma.user.findUnique({
      where: { id: assignedToUserId },
      select: { id: true, name: true, status: true },
    });
    if (!staff || staff.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Selected staff member is not active.", fieldErrors: { assignedToUserId: "Select an active staff member." } },
        { status: 400 },
      );
    }
    assignedStaffName = staff.name;
  }

  const nextFollowupDate = parsed.data.nextFollowupDate
    ? new Date(`${parsed.data.nextFollowupDate.slice(0, 10)}T00:00:00.000Z`)
    : null;

  const activitiesToCreate: {
    userId: string;
    activityType: "CREATED" | "ASSIGNED" | "FOLLOWUP_SET";
    description: string;
  }[] = [
    {
      userId: auth.user.id,
      activityType: "CREATED",
      description: `Manual lead created (${parsed.data.source}) by ${auth.user.name}.`,
    },
  ];

  if (assignedStaffName) {
    activitiesToCreate.push({
      userId: auth.user.id,
      activityType: "ASSIGNED",
      description: `Lead assigned to ${assignedStaffName}.`,
    });
  }

  if (parsed.data.nextFollowupDate) {
    activitiesToCreate.push({
      userId: auth.user.id,
      activityType: "FOLLOWUP_SET",
      description: `Next follow-up scheduled for ${parsed.data.nextFollowupDate.slice(0, 10)}.`,
    });
  }

  const lead = await prisma.lead.create({
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email.toLowerCase(),
      destination: parsed.data.destination || null,
      travelDates: parsed.data.travelDates || null,
      numTravelers: parsed.data.numTravelers,
      additionalDetails: parsed.data.additionalDetails || null,
      source: parsed.data.source,
      status: parsed.data.status,
      assignedToUserId,
      nextFollowupDate,
    },
  });
  await logLeadActivities(lead.id, activitiesToCreate);

  if (parsed.data.enrollInDrip) {
    await enrollLeadInPrimaryDrip(lead, auth.user.id);
  }

  revalidatePath("/crm");
  revalidatePath("/crm/leads");

  return NextResponse.json({ lead: serializeLead(lead) }, { status: 201 });
}
