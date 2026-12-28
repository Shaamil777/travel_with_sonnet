import type { DelayUnit, Prisma, StopReason } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logLeadActivity } from "@/lib/leadActivity";
import { sendAndLogWhatsAppTemplate } from "@/lib/whatsapp";

export function computeNextRunTime(
  delayValue: number,
  delayUnit: DelayUnit,
  from = new Date(),
): Date {
  const msMultiplier =
    delayUnit === "MINUTES"
      ? 60 * 1000
      : delayUnit === "HOURS"
        ? 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;
  return new Date(from.getTime() + delayValue * msMultiplier);
}

/**
 * Enrolls a lead in a specific drip sequence (used by both auto-enrollment and Admin manual enrollment).
 * Immediately dispatches Step 01 if its delay is 0.
 */
export async function enrollLeadInSequence(
  lead: {
    id: string;
    name: string;
    phone: string;
    destination: string | null;
    isOptedOut: boolean;
  },
  sequenceId: string,
  actorUserId?: string | null,
) {
  if (lead.isOptedOut) return null;

  const sequence = await prisma.dripSequence.findUnique({
    where: { id: sequenceId },
    include: { steps: { orderBy: { stepNumber: "asc" } } },
  });

  if (!sequence || sequence.status !== "ENABLED" || sequence.steps.length === 0) {
    return null;
  }

  const existing = await prisma.sequenceEnrollment.findFirst({
    where: { leadId: lead.id, sequenceId: sequence.id, status: "ACTIVE" },
    include: {
      lead: { select: { name: true } },
      sequence: { include: { steps: { select: { id: true } } } },
    },
  });
  if (existing) return existing;

  const firstStep = sequence.steps[0];
  const secondStep = sequence.steps[1];
  const now = new Date();

  if (firstStep.delayValue === 0) {
    const { dispatch } = await sendAndLogWhatsAppTemplate({
      lead,
      templateName: firstStep.templateName,
      sentByUserId: actorUserId ?? null,
      contextNote: `Drip "${sequence.name}" Step 01`,
    });

    const nextRunTime =
      dispatch.ok && secondStep
        ? computeNextRunTime(secondStep.delayValue, secondStep.delayUnit, now)
        : null;

    const enrollmentStatus = !dispatch.ok
      ? "STOPPED"
      : secondStep
        ? "ACTIVE"
        : "COMPLETED";

    const enrollment = await prisma.sequenceEnrollment.create({
      data: {
        leadId: lead.id,
        sequenceId: sequence.id,
        currentStep: dispatch.ok ? 1 : 0,
        nextRunTime,
        status: enrollmentStatus,
        stopReason: !dispatch.ok
          ? "SEND_FAILURE"
          : secondStep
            ? null
            : "COMPLETED",
        stoppedAt: !dispatch.ok || !secondStep ? now : null,
      },
      include: {
        lead: { select: { name: true } },
        sequence: { include: { steps: { select: { id: true } } } },
      },
    });

    await logLeadActivity({
      leadId: lead.id,
      userId: actorUserId ?? null,
      activityType: "DRIP_ENROLLED",
      description: dispatch.ok
        ? `Enrolled in "${sequence.name}" (Step 01 "${firstStep.templateName}" dispatched immediately).`
        : `Enrolled in "${sequence.name}".`,
    });
    if (!dispatch.ok) {
      await logLeadActivity({
        leadId: lead.id,
        activityType: "DRIP_STOPPED",
        description: `Drip sequence "${sequence.name}" stopped after Step 1 failed.`,
      });
    }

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
    include: {
      lead: { select: { name: true } },
      sequence: { include: { steps: { select: { id: true } } } },
    },
  });

  await logLeadActivity({
    leadId: lead.id,
    userId: actorUserId ?? null,
    activityType: "DRIP_ENROLLED",
    description: `Enrolled in "${sequence.name}" (Step 01 scheduled).`,
  });

  return enrollment;
}

/**
 * Enrolls a lead in the active primary WEB_FORM drip sequence (if one exists)
 * and immediately dispatches Step 01 if its delay is 0.
 */
export async function enrollLeadInPrimaryDrip(
  lead: {
    id: string;
    name: string;
    phone: string;
    destination: string | null;
    isOptedOut: boolean;
  },
  actorUserId?: string,
) {
  if (lead.isOptedOut) return null;

  const sequence = await prisma.dripSequence.findFirst({
    where: { trigger: "WEB_FORM", status: "ENABLED" },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });

  if (!sequence) return null;
  return enrollLeadInSequence(lead, sequence.id, actorUserId);
}

/**
 * Stops all ACTIVE drip sequence enrollments for a lead (e.g., on CONVERTED, LOST, or OPT_OUT)
 * and logs an append-only DRIP_STOPPED activity entry.
 */
export async function stopActiveEnrollmentsForLead(
  leadId: string | string[],
  reason: StopReason,
  userId?: string | null,
  tx?: Prisma.TransactionClient,
): Promise<number> {
  const db = tx ?? prisma;
  const active = await db.sequenceEnrollment.findMany({
    where: { leadId: Array.isArray(leadId) ? { in: leadId } : leadId, status: "ACTIVE" },
    select: { id: true, leadId: true },
  });
  if (!active.length) return 0;

  const stopped = await db.sequenceEnrollment.updateMany({
    where: { id: { in: active.map((row) => row.id) }, status: "ACTIVE" },
    data: {
      status: "STOPPED",
      stopReason: reason,
      stoppedAt: new Date(),
      nextRunTime: null,
    },
  });
  if (!stopped.count) return 0;

  const counts = new Map<string, number>();
  for (const row of active) counts.set(row.leadId, (counts.get(row.leadId) ?? 0) + 1);
  const entries = Array.from(counts, ([id, count]) => ({
    leadId: id,
    userId: userId ?? null,
    activityType: "DRIP_STOPPED" as const,
    description: `Stopped ${count} active drip enrollment(s) automatically (Reason: ${reason}).`,
  }));

  // Bulk requests require strict audit writes in the same serializable transaction.
  if (tx) {
    await tx.leadActivity.createMany({ data: entries });
  } else {
    for (const entry of entries) await logLeadActivity(entry);
  }
  return stopped.count;
}

export interface DripRunSummary {
  checked: number;
  dispatched: number;
  completed: number;
  stopped: number;
  failed: number;
}

/**
 * Idempotent due-step runner for scheduled drip sequences.
 * Can be called manually by Admin or on a schedule via /api/sequences/run.
 */
export async function runDueDripSteps(now = new Date()): Promise<DripRunSummary> {
  const dueEnrollments = await prisma.sequenceEnrollment.findMany({
    where: {
      status: "ACTIVE",
      nextRunTime: { lte: now },
    },
    include: {
      lead: true,
      sequence: {
        include: {
          steps: { orderBy: { stepNumber: "asc" } },
        },
      },
    },
    orderBy: { nextRunTime: "asc" },
    take: 100,
  });

  const summary: DripRunSummary = {
    checked: dueEnrollments.length,
    dispatched: 0,
    completed: 0,
    stopped: 0,
    failed: 0,
  };

  for (const enr of dueEnrollments) {
    const nextStepIndex = enr.currentStep; // 0-indexed next step since currentStep is 1-based completed count
    const step = enr.sequence.steps[nextStepIndex];

    // If sequence is currently disabled, skip without dispatching
    if (enr.sequence.status !== "ENABLED") {
      continue;
    }

    if (!step) {
      await prisma.sequenceEnrollment.update({
        where: { id: enr.id },
        data: {
          status: "COMPLETED",
          stopReason: "COMPLETED",
          nextRunTime: null,
          stoppedAt: now,
        },
      });
      summary.completed++;
      continue;
    }

    // Evaluate auto-stop rules before sending
    let stopReason: StopReason | null = null;
    if (step.stopIfOptedOut && enr.lead.isOptedOut) {
      stopReason = "OPT_OUT";
    } else if (step.stopIfConverted && enr.lead.status === "CONVERTED") {
      stopReason = "CONVERTED";
    } else if (step.stopIfLost && enr.lead.status === "LOST") {
      stopReason = "LOST";
    }

    if (stopReason) {
      await prisma.sequenceEnrollment.update({
        where: { id: enr.id },
        data: {
          status: "STOPPED",
          stopReason,
          nextRunTime: null,
          stoppedAt: now,
        },
      });
      await logLeadActivity({
        leadId: enr.leadId,
        activityType: "DRIP_STOPPED",
        description: `Drip sequence "${enr.sequence.name}" auto-stopped before Step 0${step.stepNumber} (Reason: ${stopReason}).`,
      });
      summary.stopped++;
      continue;
    }

    // Atomic optimistic lock: claim this step by checking currentStep hasn't already advanced
    const nextFollowingStep = enr.sequence.steps[nextStepIndex + 1];
    const nextRunTime = nextFollowingStep
      ? computeNextRunTime(nextFollowingStep.delayValue, nextFollowingStep.delayUnit, now)
      : null;

    const claimed = await prisma.sequenceEnrollment.updateMany({
      where: {
        id: enr.id,
        status: "ACTIVE",
        currentStep: enr.currentStep,
      },
      data: {
        currentStep: enr.currentStep + 1,
        nextRunTime,
        status: nextFollowingStep ? "ACTIVE" : "COMPLETED",
        stopReason: nextFollowingStep ? null : "COMPLETED",
        stoppedAt: nextFollowingStep ? null : now,
      },
    });

    // Already processed concurrently by another worker
    if (claimed.count === 0) {
      continue;
    }

    const { dispatch } = await sendAndLogWhatsAppTemplate({
      lead: enr.lead,
      templateName: step.templateName,
      sentByUserId: null,
      contextNote: `Drip "${enr.sequence.name}" Step 0${step.stepNumber}`,
    });

    if (!dispatch.ok) {
      await prisma.sequenceEnrollment.update({
        where: { id: enr.id },
        data: {
          status: "STOPPED",
          stopReason: "SEND_FAILURE",
          nextRunTime: null,
          stoppedAt: now,
        },
      });
      await logLeadActivity({
        leadId: enr.leadId,
        activityType: "DRIP_STOPPED",
        description: `Drip sequence "${enr.sequence.name}" stopped after Step ${step.stepNumber} failed.`,
      });
      summary.failed++;
    } else {
      summary.dispatched++;
      if (!nextFollowingStep) {
        summary.completed++;
      }
    }
  }

  return summary;
}
