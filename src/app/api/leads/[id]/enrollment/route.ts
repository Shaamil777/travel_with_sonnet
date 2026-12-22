import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { enrollmentActionSchema, formatCrmZodErrors } from "@/lib/crmValidation";
import {
  computeNextRunTime,
  enrollLeadInSequence,
  stopActiveEnrollmentsForLead,
} from "@/lib/dripHelpers";
import {
  serializeActivity,
  serializeEnrollment,
  serializeWhatsAppMessage,
} from "@/lib/crmSerializers";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { id: leadId } = await context.params;
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = enrollmentActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const input = parsed.data;

  if (input.action === "ENROLL") {
    if (lead.isOptedOut) {
      return NextResponse.json(
        { error: "Cannot enroll a lead that has opted out of WhatsApp messaging." },
        { status: 400 },
      );
    }
    if (lead.status === "CONVERTED" || lead.status === "LOST") {
      return NextResponse.json(
        { error: `Cannot enroll a ${lead.status} lead in a drip sequence.` },
        { status: 400 },
      );
    }

    await stopActiveEnrollmentsForLead(leadId, "MANUAL", auth.user.id);

    const enrollment = await enrollLeadInSequence(lead, input.sequenceId, auth.user.id);
    if (!enrollment) {
      return NextResponse.json(
        { error: "Selected sequence is disabled, empty, or does not exist." },
        { status: 400 },
      );
    }

    const [activities, messages] = await Promise.all([
      prisma.leadActivity.findMany({
        where: { leadId },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.whatsAppMessage.findMany({
        where: { leadId },
        orderBy: { sentAt: "desc" },
      }),
    ]);

    revalidatePath(`/crm/leads/${leadId}`);
    revalidatePath("/crm/sequences");

    return NextResponse.json(
      {
        enrollment: serializeEnrollment(enrollment),
        activities: activities.map(serializeActivity),
        messages: messages.map((m) => serializeWhatsAppMessage(m)),
      },
      { status: 201 },
    );
  }

  const target = input.enrollmentId
    ? await prisma.sequenceEnrollment.findFirst({
        where: { id: input.enrollmentId, leadId },
        include: {
          lead: { select: { name: true } },
          sequence: { include: { steps: { orderBy: { stepNumber: "asc" } } } },
        },
      })
    : await prisma.sequenceEnrollment.findFirst({
        where: { leadId },
        include: {
          lead: { select: { name: true } },
          sequence: { include: { steps: { orderBy: { stepNumber: "asc" } } } },
        },
        orderBy: { enrollmentDate: "desc" },
      });

  if (!target) {
    return NextResponse.json(
      { error: "No drip enrollment found for this lead." },
      { status: 404 },
    );
  }

  let updatedEnrollment;

  if (input.action === "RESUME") {
    if (lead.isOptedOut || lead.status === "CONVERTED" || lead.status === "LOST") {
      return NextResponse.json(
        { error: "Cannot resume automation for an opted-out, converted, or lost lead." },
        { status: 400 },
      );
    }
    const nextStep = target.sequence.steps[target.currentStep];
    const nextRunTime = nextStep
      ? computeNextRunTime(nextStep.delayValue, nextStep.delayUnit)
      : null;

    updatedEnrollment = await prisma.sequenceEnrollment.update({
      where: { id: target.id },
      data: {
        status: nextStep ? "ACTIVE" : "COMPLETED",
        nextRunTime,
        stopReason: nextStep ? null : "COMPLETED",
        stoppedAt: nextStep ? null : new Date(),
      },
      include: {
        lead: { select: { name: true } },
        sequence: { include: { steps: { select: { id: true } } } },
      },
    });
    await prisma.leadActivity.create({
      data: {
        leadId,
        userId: auth.user.id,
        activityType: "DRIP_ENROLLED",
        description: `Resumed drip sequence "${target.sequence.name}" (${auth.user.name}).`,
      },
    });
  } else {
    // STOP or PAUSE -> stops active enrollment with MANUAL reason
    updatedEnrollment = await prisma.sequenceEnrollment.update({
      where: { id: target.id },
      data: {
        status: "STOPPED",
        stopReason: "MANUAL",
        stoppedAt: new Date(),
        nextRunTime: null,
      },
      include: {
        lead: { select: { name: true } },
        sequence: { include: { steps: { select: { id: true } } } },
      },
    });
    await prisma.leadActivity.create({
      data: {
        leadId,
        userId: auth.user.id,
        activityType: "DRIP_STOPPED",
        description: `Manually stopped drip sequence "${target.sequence.name}" (${auth.user.name}).`,
      },
    });
  }

  const activities = await prisma.leadActivity.findMany({
    where: { leadId },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  revalidatePath(`/crm/leads/${leadId}`);
  revalidatePath("/crm/sequences");

  return NextResponse.json({
    enrollment: serializeEnrollment(updatedEnrollment),
    activities: activities.map(serializeActivity),
  });
}
