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

export const CRM_DEMO_USERS: CrmUserRecord[] = [
  {
    id: "usr-admin-1",
    name: "Sonnet Admin",
    email: "admin@travelsonnet.com",
    role: "ADMIN",
    status: "ACTIVE",
    createdAt: "2026-11-01",
    lastLoginAt: "2026-12-17 09:40",
  },
  {
    id: "usr-staff-1",
    name: "Ananya Nair",
    email: "ananya@travelsonnet.com",
    role: "STAFF",
    status: "ACTIVE",
    createdAt: "2026-11-05",
    lastLoginAt: "2026-12-17 09:15",
  },
  {
    id: "usr-staff-2",
    name: "Rahul Menon",
    email: "rahul@travelsonnet.com",
    role: "STAFF",
    status: "ACTIVE",
    createdAt: "2026-11-12",
    lastLoginAt: "2026-12-16 18:20",
  },
  {
    id: "usr-staff-3",
    name: "Meera Kurian",
    email: "meera@travelsonnet.com",
    role: "STAFF",
    status: "INACTIVE",
    createdAt: "2026-10-20",
    lastLoginAt: "2026-11-28 14:10",
  },
];

export const CRM_DEMO_LEADS: CrmLeadRecord[] = [
  {
    id: "lead-1001",
    name: "Aarav Sharma",
    phone: "+91 98450 11223",
    email: "aarav.sharma@example.com",
    destination: "Meghalaya & Kaziranga",
    travelDates: "Jan 15 – Jan 22, 2027",
    numTravelers: 4,
    additionalDetails: "Family trip from Kochi, interested in living root bridges and homestays.",
    source: "WEB_FORM",
    status: "NEW",
    assignedToUserId: "usr-staff-1",
    nextFollowupDate: "2026-12-17",
    isOptedOut: false,
    createdAt: "2026-12-17 08:30",
    updatedAt: "2026-12-17 08:30",
  },
  {
    id: "lead-1002",
    name: "Priya Krishnan",
    phone: "+91 98951 44556",
    email: "priya.k@example.com",
    destination: "Arunachal Pradesh — Tawang",
    travelDates: "Feb 10 – Feb 18, 2027",
    numTravelers: 2,
    additionalDetails: "Looking for women-friendly small group batch.",
    source: "WEB_FORM",
    status: "CONTACTED",
    assignedToUserId: "usr-staff-1",
    nextFollowupDate: "2026-12-15",
    isOptedOut: false,
    createdAt: "2026-12-14 14:15",
    updatedAt: "2026-12-15 11:00",
  },
  {
    id: "lead-1003",
    name: "Vikram Deshmukh",
    phone: "+91 97400 77889",
    email: "vikram.d@example.com",
    destination: "Strangers Camp — Ziro Valley",
    travelDates: "Mar 2027",
    numTravelers: 1,
    additionalDetails: "Solo traveller enquired by phone call about Strangers Camp dates.",
    source: "PHONE_CALL",
    status: "FOLLOW_UP",
    assignedToUserId: "usr-staff-2",
    nextFollowupDate: "2026-12-16",
    isOptedOut: false,
    createdAt: "2026-12-12 16:45",
    updatedAt: "2026-12-16 10:20",
  },
  {
    id: "lead-1004",
    name: "Neha & Arjun Varma",
    phone: "+91 96330 22334",
    email: "neha.varma@example.com",
    destination: "Kerala Backwaters & Munnar",
    travelDates: "Jan 25 – Jan 30, 2027",
    numTravelers: 6,
    additionalDetails: "Custom family reunion itinerary with senior-friendly pacing.",
    source: "REFERRAL",
    status: "INTERESTED",
    assignedToUserId: "usr-staff-1",
    nextFollowupDate: "2026-12-19",
    isOptedOut: false,
    createdAt: "2026-12-10 11:20",
    updatedAt: "2026-12-16 17:05",
  },
  {
    id: "lead-1005",
    name: "Rohan Iyer",
    phone: "+91 94470 99881",
    email: "rohan.iyer@example.com",
    destination: "Meghalaya Signature 6D/5N",
    travelDates: "Dec 26 – Dec 31, 2026",
    numTravelers: 3,
    additionalDetails: "Confirmed booking for December batch.",
    source: "WEB_FORM",
    status: "CONVERTED",
    assignedToUserId: "usr-staff-2",
    nextFollowupDate: null,
    isOptedOut: false,
    createdAt: "2026-12-02 09:10",
    updatedAt: "2026-12-08 15:30",
  },
  {
    id: "lead-1006",
    name: "Divya Mathew",
    phone: "+91 98471 66554",
    email: "divya.m@example.com",
    destination: "Sikkim & Gangtok",
    travelDates: "Flexible",
    numTravelers: 2,
    additionalDetails: "Postponed travel plans to late 2027. Requested no WhatsApp follow-ups.",
    source: "WALK_IN",
    status: "LOST",
    assignedToUserId: null,
    nextFollowupDate: null,
    isOptedOut: true,
    createdAt: "2026-12-01 13:00",
    updatedAt: "2026-12-06 16:40",
  },
];

export const CRM_DEMO_ACTIVITIES: CrmActivityRecord[] = [
  {
    id: "act-1",
    leadId: "lead-1001",
    userId: null,
    userName: "System",
    activityType: "CREATED",
    description: "Lead captured via public website package enquiry form.",
    createdAt: "2026-12-17 08:30",
  },
  {
    id: "act-2",
    leadId: "lead-1001",
    userId: null,
    userName: "System",
    activityType: "DRIP_ENROLLED",
    description: 'Enrolled in "New Web Enquiry Follow-up" sequence (Step 01 dispatched).',
    createdAt: "2026-12-17 08:30",
  },
  {
    id: "act-3",
    leadId: "lead-1002",
    userId: "usr-staff-1",
    userName: "Ananya Nair",
    activityType: "NOTE_ADDED",
    description: "Spoke on phone; prefers February women-only departure. Sending itinerary PDF.",
    createdAt: "2026-12-15 11:00",
  },
  {
    id: "act-4",
    leadId: "lead-1002",
    userId: "usr-staff-1",
    userName: "Ananya Nair",
    activityType: "STATUS_CHANGED",
    description: "Stage changed from New to Contacted.",
    createdAt: "2026-12-15 11:01",
  },
  {
    id: "act-5",
    leadId: "lead-1005",
    userId: "usr-staff-2",
    userName: "Rahul Menon",
    activityType: "DRIP_STOPPED",
    description: "Active drip sequence stopped automatically (Reason: CONVERTED).",
    createdAt: "2026-12-08 15:30",
  },
];

export const CRM_DEMO_MESSAGES: CrmWhatsAppMessageRecord[] = [
  {
    id: "msg-1",
    leadId: "lead-1001",
    templateName: "enquiry_acknowledgement_v1",
    messageContent:
      "Hi Aarav Sharma, thank you for enquiring with Travel with Sonnet about Meghalaya & Kaziranga. Our travel coordinator will connect with you shortly.",
    externalMessageId: "wamid.sandbox.100101",
    deliveryStatus: "DELIVERED",
    failureReason: null,
    sentByUserName: "Automation (Step 01)",
    sentAt: "2026-12-17 08:30",
  },
  {
    id: "msg-2",
    leadId: "lead-1002",
    templateName: "enquiry_acknowledgement_v1",
    messageContent:
      "Hi Priya Krishnan, thank you for enquiring with Travel with Sonnet about Arunachal Pradesh — Tawang. Our travel coordinator will connect with you shortly.",
    externalMessageId: "wamid.sandbox.100201",
    deliveryStatus: "READ",
    failureReason: null,
    sentByUserName: "Automation (Step 01)",
    sentAt: "2026-12-14 14:15",
  },
  {
    id: "msg-3",
    leadId: "lead-1002",
    templateName: "itinerary_assistance_v1",
    messageContent:
      "Hi Priya Krishnan, hope you're doing well! Would you like us to share curated itineraries and pricing options for Arunachal Pradesh — Tawang?",
    externalMessageId: "wamid.sandbox.100202",
    deliveryStatus: "DELIVERED",
    failureReason: null,
    sentByUserName: "Automation (Step 02)",
    sentAt: "2026-12-15 14:15",
  },
];

export const CRM_DEMO_SEQUENCES: CrmDripSequenceRecord[] = [
  {
    id: "seq-primary-web",
    name: "New Web Enquiry Follow-up",
    description:
      "Baseline 3-step automated WhatsApp follow-up sequence triggered immediately after website enquiry submission.",
    trigger: "WEB_FORM",
    status: "ENABLED",
    createdAt: "2026-11-01",
    steps: [
      {
        id: "step-1",
        stepNumber: 1,
        stepName: "Immediate Acknowledgement",
        delayValue: 0,
        delayUnit: "HOURS",
        templateName: "enquiry_acknowledgement_v1",
        stopIfConverted: true,
        stopIfLost: true,
        stopIfOptedOut: true,
      },
      {
        id: "step-2",
        stepNumber: 2,
        stepName: "24-Hour Itinerary Assistance",
        delayValue: 24,
        delayUnit: "HOURS",
        templateName: "itinerary_assistance_v1",
        stopIfConverted: true,
        stopIfLost: true,
        stopIfOptedOut: true,
      },
      {
        id: "step-3",
        stepNumber: 3,
        stepName: "72-Hour Offer & Callback",
        delayValue: 72,
        delayUnit: "HOURS",
        templateName: "offer_callback_v1",
        stopIfConverted: true,
        stopIfLost: true,
        stopIfOptedOut: true,
      },
    ],
  },
];

export const CRM_DEMO_ENROLLMENTS: CrmEnrollmentRecord[] = [
  {
    id: "enr-1",
    leadId: "lead-1001",
    leadName: "Aarav Sharma",
    sequenceId: "seq-primary-web",
    sequenceName: "New Web Enquiry Follow-up",
    enrollmentDate: "2026-12-17 08:30",
    currentStep: 1,
    totalSteps: 3,
    nextRunTime: "2026-12-18 08:30",
    status: "ACTIVE",
    stopReason: null,
  },
  {
    id: "enr-2",
    leadId: "lead-1002",
    leadName: "Priya Krishnan",
    sequenceId: "seq-primary-web",
    sequenceName: "New Web Enquiry Follow-up",
    enrollmentDate: "2026-12-14 14:15",
    currentStep: 2,
    totalSteps: 3,
    nextRunTime: "2026-12-17 14:15",
    status: "ACTIVE",
    stopReason: null,
  },
  {
    id: "enr-3",
    leadId: "lead-1005",
    leadName: "Rohan Iyer",
    sequenceId: "seq-primary-web",
    sequenceName: "New Web Enquiry Follow-up",
    enrollmentDate: "2026-12-02 09:10",
    currentStep: 2,
    totalSteps: 3,
    nextRunTime: null,
    status: "STOPPED",
    stopReason: "CONVERTED",
  },
];
