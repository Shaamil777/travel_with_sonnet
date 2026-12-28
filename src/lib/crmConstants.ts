export type CrmUserRole = "ADMIN" | "STAFF";
export type CrmUserStatus = "ACTIVE" | "INACTIVE";

export type LeadStageValue =
  | "NEW"
  | "CONTACTED"
  | "FOLLOW_UP"
  | "INTERESTED"
  | "CONVERTED"
  | "LOST";

export type LeadSourceValue =
  | "WEB_FORM"
  | "PHONE_CALL"
  | "WALK_IN"
  | "REFERRAL"
  | "SOCIAL_MEDIA"
  | "OTHER";

export type ActivityTypeValue =
  | "CREATED"
  | "STATUS_CHANGED"
  | "NOTE_ADDED"
  | "WHATSAPP_SENT"
  | "ASSIGNED"
  | "FOLLOWUP_SET"
  | "DRIP_ENROLLED"
  | "DRIP_STOPPED"
  | "EDITED";

export type MessageStatusValue = "SENT" | "DELIVERED" | "READ" | "FAILED";
export type SequenceTriggerValue = "WEB_FORM" | "MANUAL" | "STATUS_CHANGE";
export type SequenceStatusValue = "ENABLED" | "DISABLED";
export type DelayUnitValue = "MINUTES" | "HOURS" | "DAYS";
export type EnrollmentStatusValue = "ACTIVE" | "PAUSED" | "COMPLETED" | "STOPPED";
export type BookingStatusValue = "CONFIRMED" | "PARTIAL_PAID" | "PAID" | "CANCELLED";
export type PaymentMethodValue = "UPI" | "BANK_TRANSFER" | "CASH" | "CARD";
export type StopReasonValue =
  | "MANUAL"
  | "CONVERTED"
  | "LOST"
  | "OPT_OUT"
  | "SEND_FAILURE"
  | "COMPLETED";

export interface CrmNavItem {
  href: string;
  code: string;
  label: string;
  adminOnly?: boolean;
}

export const CRM_NAV_ITEMS: CrmNavItem[] = [
  { href: "/crm", code: "01", label: "Dashboard" },
  { href: "/crm/leads", code: "02", label: "Leads & Pipeline" },
  { href: "/crm/bookings", code: "03", label: "Bookings" },
  { href: "/crm/sequences", code: "04", label: "Drip Sequences", adminOnly: true },
  { href: "/crm/users", code: "05", label: "Staff & Users", adminOnly: true },
  { href: "/crm/leads/import", code: "06", label: "Bulk Import", adminOnly: true },
  { href: "/crm/whatsapp-ai", code: "07", label: "WhatsApp AI", adminOnly: true },
];

export const BOOKING_STATUSES: { value: BookingStatusValue; label: string }[] = [
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PARTIAL_PAID", label: "Partial Paid" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const BOOKING_STATUS_LABEL: Record<BookingStatusValue, string> = Object.fromEntries(
  BOOKING_STATUSES.map((s) => [s.value, s.label]),
) as Record<BookingStatusValue, string>;

export const PAYMENT_METHODS: { value: PaymentMethodValue; label: string }[] = [
  { value: "UPI", label: "UPI" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethodValue, string> = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label]),
) as Record<PaymentMethodValue, string>;

export const LEAD_STAGES: { value: LeadStageValue; label: string; description: string }[] = [
  { value: "NEW", label: "New", description: "Enquiry received and recorded" },
  { value: "CONTACTED", label: "Contacted", description: "Customer has been contacted" },
  { value: "FOLLOW_UP", label: "Follow-up", description: "Further contact is required" },
  { value: "INTERESTED", label: "Interested", description: "Customer has expressed interest" },
  { value: "CONVERTED", label: "Converted", description: "Enquiry has converted" },
  { value: "LOST", label: "Lost", description: "Enquiry did not convert" },
];

export const LEAD_STAGE_LABEL: Record<LeadStageValue, string> = Object.fromEntries(
  LEAD_STAGES.map((s) => [s.value, s.label]),
) as Record<LeadStageValue, string>;

export function stageChangeSummary(from: LeadStageValue, to: LeadStageValue, actor?: string) {
  const action = actor ? `${actor} changed the stage` : "Stage changed";
  return `${action} from ${LEAD_STAGE_LABEL[from]} to ${LEAD_STAGE_LABEL[to]}.`;
}

export const LEAD_SOURCES: { value: LeadSourceValue; label: string; manualAllowed: boolean }[] = [
  { value: "WEB_FORM", label: "Web Form", manualAllowed: false },
  { value: "PHONE_CALL", label: "Phone Call", manualAllowed: true },
  { value: "WALK_IN", label: "Walk-in", manualAllowed: true },
  { value: "REFERRAL", label: "Referral", manualAllowed: true },
  { value: "SOCIAL_MEDIA", label: "Social Media", manualAllowed: true },
  { value: "OTHER", label: "Other", manualAllowed: true },
];

export const LEAD_SOURCE_LABEL: Record<LeadSourceValue, string> = Object.fromEntries(
  LEAD_SOURCES.map((s) => [s.value, s.label]),
) as Record<LeadSourceValue, string>;

export const ACTIVITY_TYPE_LABEL: Record<ActivityTypeValue, string> = {
  CREATED: "Lead Created",
  STATUS_CHANGED: "Status Change",
  NOTE_ADDED: "Internal Note",
  WHATSAPP_SENT: "WhatsApp Sent",
  ASSIGNED: "Assignment",
  FOLLOWUP_SET: "Follow-up Set",
  DRIP_ENROLLED: "Drip Enrolled",
  DRIP_STOPPED: "Drip Stopped",
  EDITED: "Lead Edited",
};

export const MESSAGE_STATUS_LABEL: Record<MessageStatusValue, string> = {
  SENT: "Sent",
  DELIVERED: "Delivered",
  READ: "Read",
  FAILED: "Failed",
};

export const ENROLLMENT_STATUS_LABEL: Record<EnrollmentStatusValue, string> = {
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  STOPPED: "Stopped",
};

export const SEQUENCE_TRIGGERS: { value: SequenceTriggerValue; label: string }[] = [
  { value: "WEB_FORM", label: "Website Enquiry Submission" },
  { value: "MANUAL", label: "Manual Enrollment" },
  { value: "STATUS_CHANGE", label: "Lead Stage Change" },
];

export const DELAY_UNITS: { value: DelayUnitValue; label: string }[] = [
  { value: "MINUTES", label: "Minutes" },
  { value: "HOURS", label: "Hours" },
  { value: "DAYS", label: "Days" },
];

export interface WhatsAppTemplateOption {
  name: string;
  label: string;
  body: string;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplateOption[] = [
  {
    name: "enquiry_acknowledgement_v1",
    label: "Step 01 — Enquiry Acknowledgement",
    body: "Hi {{name}}, thank you for enquiring with Travel with Sonnet about {{destination}}. Our travel coordinator will connect with you shortly.",
  },
  {
    name: "itinerary_assistance_v1",
    label: "Step 02 — Itinerary & Package Assistance (24h)",
    body: "Hi {{name}}, hope you're doing well! Would you like us to share curated itineraries and pricing options for {{destination}}?",
  },
  {
    name: "offer_callback_v1",
    label: "Step 03 — Offer & Callback Follow-up (72h)",
    body: "Hi {{name}}, we have limited seats on upcoming departures for {{destination}}. Reply here or schedule a quick callback with our team.",
  },
  {
    name: "custom_quote_ready_v1",
    label: "Custom Itinerary Ready",
    body: "Hi {{name}}, your customised travel plan for {{destination}} is ready. Let us know a good time to walk you through the details.",
  },
];

export function renderTemplatePreview(
  templateName: string,
  vars: { name: string; destination?: string | null },
): string {
  const tpl = WHATSAPP_TEMPLATES.find((t) => t.name === templateName);
  if (!tpl) return "";
  return tpl.body
    .replace(/\{\{name\}\}/g, vars.name || "Traveller")
    .replace(/\{\{destination\}\}/g, vars.destination || "your upcoming trip");
}

export function getFollowupState(
  nextFollowupDate: string | null | undefined,
  status: LeadStageValue,
  referenceDate = new Date().toISOString().slice(0, 10),
): "OVERDUE" | "TODAY" | "UPCOMING" | "NONE" {
  if (!nextFollowupDate || status === "CONVERTED" || status === "LOST") {
    return "NONE";
  }
  const dateOnly = nextFollowupDate.slice(0, 10);
  if (dateOnly < referenceDate) return "OVERDUE";
  if (dateOnly === referenceDate) return "TODAY";
  return "UPCOMING";
}
