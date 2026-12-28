import type {
  ActivityTypeValue,
  CrmUserRole,
  CrmUserStatus,
  DelayUnitValue,
  EnrollmentStatusValue,
  LeadSourceValue,
  LeadStageValue,
  MessageStatusValue,
  SequenceStatusValue,
  SequenceTriggerValue,
  StopReasonValue,
} from "@/lib/crmConstants";

export interface CrmUserRecord {
  id: string;
  name: string;
  email: string;
  role: CrmUserRole;
  status: CrmUserStatus;
  autoAssignEnabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CrmLeadRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  destination: string;
  travelDates: string;
  numTravelers: number | null;
  additionalDetails: string;
  source: LeadSourceValue;
  status: LeadStageValue;
  assignedToUserId: string | null;
  nextFollowupDate: string | null;
  isOptedOut: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivityRecord {
  id: string;
  leadId: string;
  userId: string | null;
  userName: string;
  activityType: ActivityTypeValue;
  description: string;
  createdAt: string;
  createdAtIso: string;
}

export interface CrmWhatsAppMessageRecord {
  id: string;
  leadId: string;
  templateName: string;
  messageContent: string;
  externalMessageId: string;
  deliveryStatus: MessageStatusValue;
  failureReason: string | null;
  sentByUserName: string;
  sentAt: string;
}

export interface CrmDripStepRecord {
  id: string;
  stepNumber: number;
  stepName: string;
  delayValue: number;
  delayUnit: DelayUnitValue;
  templateName: string;
  stopIfConverted: boolean;
  stopIfLost: boolean;
  stopIfOptedOut: boolean;
}

export interface CrmDripSequenceRecord {
  id: string;
  name: string;
  description: string;
  trigger: SequenceTriggerValue;
  status: SequenceStatusValue;
  createdAt: string;
  steps: CrmDripStepRecord[];
}

export interface CrmEnrollmentRecord {
  id: string;
  leadId: string;
  leadName: string;
  sequenceId: string;
  sequenceName: string;
  enrollmentDate: string;
  currentStep: number;
  totalSteps: number;
  nextRunTime: string | null;
  status: EnrollmentStatusValue;
  stopReason: StopReasonValue | null;
}
