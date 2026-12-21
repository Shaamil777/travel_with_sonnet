import type { DelayUnit, StopReason } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { renderTemplatePreview } from "@/lib/crmConstants";

export function computeNextRunTime(delayValue: number, delayUnit: DelayUnit, from = new Date()): Date {
  const msMultiplier =
    delayUnit === "MINUTES"
      ? 60 * 1000
      : delayUnit === "HOURS"
        ? 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;
  return new Date(from.getTime() + delayValue * msMultiplier);
}

/**
 * Enrolls a lead in the active primary WEB_FORM drip sequence (if one exists)
 * and immediately dispatches Step 01 if its delay is 0.
 */
export async function enrollLeadInPrimaryDrip(lead: {
  id: string;
  name: string;
  destination: string | null;
  isOptedOut: boolean;
}) {
  if (lead.isOptedOut) return null;

  const sequence = await prisma.dripSequence.findFirst({
    where: { trigger: "WEB_FORM", status: "ENABLED" },
    include: { steps: { orderBy: { stepNumber: "asc" } } },
    orderBy: { createdAt: "asc" },
  });

  if (!sequence || sequence.steps.length === 0) return null;

  const existing = await prisma.sequenceEnrollment.findFirst({
    where: { leadId: lead.id, sequenceId: sequence.id, status: "ACTIVE" },
  });
  if (existing) return existing;

  const firstStep = sequence.steps[0];
  const secondStep = sequence.steps[1];
  const now = new Date();

  if (firstStep.delayValue === 0) {
    const messageContent = renderTemplatePreview(firstStep.templateName, {
      name: lead.name,
      destination: lead.destination,
    });

    await prisma.whatsAppMessage.create({
      data: {
        leadId: lead.id,
        templateName: firstStep.templateName,
        messageContent,
        externalMessageId: `wamid.sandbox.${Date.now()}`,
        deliveryStatus: "SENT",
      },
    });

    const nextRunTime = secondStep
      ? computeNextRunTime(secondStep.delayValue, secondStep.delayUnit, now)
      : null;

    const enrollment = await prisma.sequenceEnrollment.create({
      data: {
        leadId: lead.id,
        sequenceId: sequence.id,
        currentStep: 1,
        nextRunTime,
        status: secondStep ? "ACTIVE" : "COMPLETED",
      },
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        activityType: "DRIP_ENROLLED",
        description: `Enrolled in "${sequence.name}" (Step 01 "${firstStep.templateName}" dispatched immediately).`,
      },
    });

    return enrollment;
  }

  const nextRunTime = computeNextRunTime(firstStep.delayValue, firstStep.delayUnit, now);
  const enrollment = await prisma.sequenceEnrollment.create({
    data: {
      leadId: lead.id,
      sequenceId: sequence.id,
      currentStep: 0,
      nextRunTime,
      status: "ACTIVE",
    },
  });

  await prisma.leadActivity.create({
    data: {
      leadId: lead.id,
      activityType: "DRIP_ENROLLED",
      description: `Enrolled in "${sequence.name}" (Step 01 scheduled).`,
    },
  });

  return enrollment;
}

/**
 * Stops all ACTIVE drip sequence enrollments for a lead (e.g., on CONVERTED, LOST, or OPT_OUT)
 * and logs an append-only DRIP_STOPPED activity entry.
 */
export async function stopActiveEnrollmentsForLead(
  leadId: string,
  reason: StopReason,
  userId?: string | null,
): Promise<number> {
  const active = await prisma.sequenceEnrollment.findMany({
    where: { leadId, status: "ACTIVE" },
    select: { id: true },
  });

  if (active.length === 0) return 0;

  await prisma.sequenceEnrollment.updateMany({
    where: { leadId, status: "ACTIVE" },
    data: {
      status: "STOPPED",
      stopReason: reason,
      stoppedAt: new Date(),
      nextRunTime: null,
    },
  });

  await prisma.leadActivity.create({
    data: {
      leadId,
      userId: userId ?? null,
      activityType: "DRIP_STOPPED",
      description: `Stopped ${active.length} active drip enrollment(s) automatically (Reason: ${reason}).`,
    },
  });

  return active.length;
}
