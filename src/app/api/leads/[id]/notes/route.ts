import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors, leadNoteSchema } from "@/lib/crmValidation";
import { serializeActivity } from "@/lib/crmSerializers";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const lead = await prisma.lead.findUnique({
    where: { id },
    select: { id: true, assignedToUserId: true },
  });
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json({ error: "Forbidden: lead is not assigned to you" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = leadNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const activity = await prisma.leadActivity.create({
    data: {
      leadId: id,
      userId: auth.user.id,
      activityType: "NOTE_ADDED",
      description: parsed.data.note,
    },
    include: { user: { select: { name: true } } },
  });

  revalidatePath("/crm");
  revalidatePath(`/crm/leads/${id}`);

  return NextResponse.json({ activity: serializeActivity(activity) }, { status: 201 });
}
