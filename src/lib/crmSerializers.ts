import type {
  DripSequence,
  DripStep,
  Lead,
  LeadActivity,
  SequenceEnrollment,
  User,
  WhatsAppMessage,
} from "@prisma/client";
import { LEAD_STAGES, stageChangeSummary } from "@/lib/crmConstants";
import type {
  CrmActivityRecord,
  CrmDripSequenceRecord,
  CrmEnrollmentRecord,
  CrmLeadRecord,
  CrmUserRecord,
  CrmWhatsAppMessageRecord,
} from "@/data/crm";

function formatDateTime(date: Date | null | undefined): string {
  if (!date) return "";
  return date.toISOString().slice(0, 16).replace("T", " ");
}

function formatDateOnly(date: Date | null | undefined): string | null {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}

export function serializeUser(
  user: Pick<User, keyof CrmUserRecord>,
): CrmUserRecord {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status === "ACTIVE" ? "ACTIVE" : "INACTIVE",
    autoAssignEnabled: user.autoAssignEnabled,
    createdAt: user.createdAt.toISOString().slice(0, 10),
    lastLoginAt: user.lastLoginAt ? formatDateTime(user.lastLoginAt) : null,
  };
}

export function serializeLead(lead: Lead): CrmLeadRecord {
  return {
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    destination: lead.destination ?? "",
    travelDates: lead.travelDates ?? "",
    numTravelers: lead.numTravelers,
    additionalDetails: lead.additionalDetails ?? "",
    source: lead.source,
    status: lead.status,
    assignedToUserId: lead.assignedToUserId,
    nextFollowupDate: formatDateOnly(lead.nextFollowupDate),
    isOptedOut: lead.isOptedOut,
    createdAt: formatDateTime(lead.createdAt),
    updatedAt: formatDateTime(lead.updatedAt),
  };
}

export function serializeActivity(
  act: LeadActivity & { user?: { name: string } | null },
): CrmActivityRecord {
  let description = act.description;
  // Render older enum-based summaries without modifying append-only history.
  if (act.activityType === "STATUS_CHANGED") {
    const match = /^Stage changed from ([A-Z_]+) to ([A-Z_]+)\.$/.exec(description);
    if (match) {
      const from = LEAD_STAGES.find((stage) => stage.value === match[1]);
      const to = LEAD_STAGES.find((stage) => stage.value === match[2]);
      if (from && to) description = stageChangeSummary(from.value, to.value, act.user?.name);
    }
  }
  return {
    id: act.id,
    leadId: act.leadId,
    userId: act.userId,
    userName: act.user?.name?.trim() || "System",
    activityType: act.activityType,
    description,
    createdAt: formatDateTime(act.createdAt),
    createdAtIso: act.createdAt.toISOString(),
  };
}

export function serializeWhatsAppMessage(
  msg: WhatsAppMessage,
  senderName = "System / CRM",
): CrmWhatsAppMessageRecord {
  return {
    id: msg.id,
    leadId: msg.leadId,
    templateName: msg.templateName,
    messageContent: msg.messageContent,
    externalMessageId: msg.externalMessageId ?? "",
    deliveryStatus: msg.deliveryStatus,
    failureReason: msg.failureReason,
    sentByUserName: senderName,
    sentAt: formatDateTime(msg.sentAt),
  };
}

export function serializeEnrollment(
  enr: SequenceEnrollment & {
    lead?: { name: string };
    sequence: { name: string; steps: { id: string }[] };
  },
): CrmEnrollmentRecord {
  return {
    id: enr.id,
    leadId: enr.leadId,
    leadName: enr.lead?.name ?? "",
    sequenceId: enr.sequenceId,
    sequenceName: enr.sequence.name,
    enrollmentDate: formatDateTime(enr.enrollmentDate),
    currentStep: enr.currentStep,
    totalSteps: enr.sequence.steps.length,
    nextRunTime: enr.nextRunTime ? formatDateTime(enr.nextRunTime) : null,
    status: enr.status,
    stopReason: enr.stopReason,
  };
}

export function serializeSequence(
  seq: DripSequence & { steps: DripStep[] },
): CrmDripSequenceRecord {
  const sortedSteps = [...seq.steps].sort((a, b) => a.stepNumber - b.stepNumber);
  return {
    id: seq.id,
    name: seq.name,
    description: seq.description ?? "",
    trigger: seq.trigger,
    status: seq.status,
    createdAt: seq.createdAt.toISOString().slice(0, 10),
    steps: sortedSteps.map((s) => ({
      id: s.id,
      stepNumber: s.stepNumber,
      stepName: s.stepName ?? `Step ${s.stepNumber}`,
      delayValue: s.delayValue,
      delayUnit: s.delayUnit,
      templateName: s.templateName,
      stopIfConverted: s.stopIfConverted,
      stopIfLost: s.stopIfLost,
      stopIfOptedOut: s.stopIfOptedOut,
    })),
  };
}
