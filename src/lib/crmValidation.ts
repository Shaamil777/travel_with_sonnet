import { z } from "zod";
import { quotePricingFields, quotePricingSchema, type QuotePricing } from "./quotes";

export const leadStageEnum = z.enum([
  "NEW",
  "CONTACTED",
  "FOLLOW_UP",
  "INTERESTED",
  "CONVERTED",
  "LOST",
]);

export const leadSourceEnum = z.enum([
  "WEB_FORM",
  "PHONE_CALL",
  "WALK_IN",
  "REFERRAL",
  "SOCIAL_MEDIA",
  "OTHER",
]);

export const publicEnquirySchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(30),
  email: z.string().trim().email("Enter a valid email address").max(160),
  destination: z.string().trim().max(160).optional().default(""),
  travelDates: z.string().trim().max(120).optional().default(""),
  numTravelers: z
    .union([z.number().int().min(1).max(200), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined || val === "") return null;
      const n = typeof val === "number" ? val : Number(val);
      return Number.isFinite(n) && n >= 1 ? Math.floor(n) : null;
    }),
  additionalDetails: z.string().trim().max(2000).optional().default(""),
});

export const manualLeadCreateSchema = publicEnquirySchema.extend({
  source: leadSourceEnum.default("PHONE_CALL"),
  status: leadStageEnum.default("NEW"),
  assignedToUserId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  nextFollowupDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (v) => !v || /^\d{4}-\d{2}-\d{2}/.test(v),
      "Follow-up date must be in YYYY-MM-DD format",
    )
    .transform((v) => (v ? v : null)),
  enrollInDrip: z.boolean().optional().default(false),
});

export const leadUpdateSchema = z.object({
  name: z.string().trim().min(2, "Customer name must be at least 2 characters").max(120).optional(),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(30).optional(),
  email: z.string().trim().email("Enter a valid email address").max(160).optional(),
  destination: z.string().trim().max(160).nullable().optional(),
  travelDates: z.string().trim().max(120).nullable().optional(),
  numTravelers: z
    .union([z.number().int().min(1).max(200), z.null()])
    .optional(),
  additionalDetails: z.string().trim().max(2000).nullable().optional(),
  status: leadStageEnum.optional(),
  assignedToUserId: z.string().trim().nullable().optional(),
  nextFollowupDate: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (v) => v === undefined || v === null || v === "" || /^\d{4}-\d{2}-\d{2}/.test(v),
      "Follow-up date must be in YYYY-MM-DD format",
    ),
  isOptedOut: z.boolean().optional(),
});

export const leadNoteSchema = z.object({
  note: z.string().trim().min(2, "Note must be at least 2 characters").max(2000),
});

export const userRoleEnum = z.enum(["ADMIN", "STAFF"]);
export const userStatusEnum = z.enum(["ACTIVE", "INACTIVE"]);

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(160),
  role: userRoleEnum.default("STAFF"),
  status: userStatusEnum.default("ACTIVE"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120).optional(),
  email: z.string().trim().email("Enter a valid email address").max(160).optional(),
  role: userRoleEnum.optional(),
  status: userStatusEnum.optional(),
  password: z.string().min(8, "New password must be at least 8 characters").max(128).optional(),
});

// AdminDatePicker sends calendar dates. Keep the entire last day valid in India.
const validUntil = z.iso.date()
  .transform((day) => new Date(day + "T23:59:59.999+05:30"))
  .refine((date) => date.getTime() >= Date.now(), "Validity date cannot be in the past");

const quoteFields = z.strictObject({
  ...quotePricingFields,
  packageSlug: z.string().trim().min(1).nullish(),
  title: z.string().trim().min(1, "Trip title is required"),
  destination: z.string().trim().min(1, "Destination is required"),
  travelDate: z.union([z.iso.date(), z.literal("")]).nullish()
    .transform((day) => day ? new Date(day) : null),
  validUntil,
  inclusions: z.string().trim(),
  exclusions: z.string().trim(),
  notes: z.string().trim().nullish(),
});

function withQuoteTotal<T extends Partial<QuotePricing>>(
  input: T, pricing: QuotePricing, ctx: z.RefinementCtx,
) {
  const result = quotePricingSchema.safeParse(pricing);
  if (!result.success) {
    for (const issue of result.error.issues) {
      ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
    return z.NEVER;
  }
  return { ...input, totalAmount: result.data };
}

export const createQuoteSchema = quoteFields.extend({
  leadId: z.string().trim().min(1, "Lead ID is required"),
  travelersCount: quotePricingFields.travelersCount.default(1),
  discount: quotePricingFields.discount.default(0),
}).transform((input, ctx) => withQuoteTotal(input, input, ctx));

// Validate PATCH pricing against the saved quote, without resetting omitted fields.
export function updateQuoteSchema(existing: QuotePricing) {
  return quoteFields.partial().extend({
    status: z.enum(["DRAFT", "SENT", "ACCEPTED", "EXPIRED"]).optional(),
  }).refine((patch) => Object.keys(patch).length > 0, "Provide at least one change")
    .transform((patch, ctx) => withQuoteTotal(patch, { ...existing, ...patch }, ctx));
}

export const whatsappSendSchema = z.object({
  leadId: z.string().trim().min(1, "Lead ID is required"),
  templateName: z.string().trim().min(1, "Template name is required").max(120),
  quoteId: z.string().trim().min(1).optional(),
});

export const sequenceTriggerEnum = z.enum(["WEB_FORM", "MANUAL", "STATUS_CHANGE"]);
export const sequenceStatusEnum = z.enum(["ENABLED", "DISABLED"]);
export const delayUnitEnum = z.enum(["MINUTES", "HOURS", "DAYS"]);

export const dripStepInputSchema = z.object({
  stepNumber: z.number().int().min(1).optional(),
  stepName: z.string().trim().min(2, "Step name must be at least 2 characters").max(120),
  delayValue: z.number().int().min(0, "Delay must be 0 or greater").max(3650),
  delayUnit: delayUnitEnum.default("HOURS"),
  templateName: z.string().trim().min(1, "Template is required").max(120),
  stopIfConverted: z.boolean().optional().default(true),
  stopIfLost: z.boolean().optional().default(true),
  stopIfOptedOut: z.boolean().optional().default(true),
});

export const sequenceCreateSchema = z.object({
  name: z.string().trim().min(3, "Sequence name must be at least 3 characters").max(160),
  description: z.string().trim().max(500).optional().default(""),
  trigger: sequenceTriggerEnum.default("WEB_FORM"),
  status: sequenceStatusEnum.default("ENABLED"),
  steps: z.array(dripStepInputSchema).min(1, "At least one sequence step is required"),
});

export const sequenceUpdateSchema = z.object({
  name: z.string().trim().min(3, "Sequence name must be at least 3 characters").max(160).optional(),
  description: z.string().trim().max(500).optional(),
  trigger: sequenceTriggerEnum.optional(),
  status: sequenceStatusEnum.optional(),
  steps: z.array(dripStepInputSchema).min(1, "At least one sequence step is required").optional(),
});

export const enrollmentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ENROLL"),
    sequenceId: z.string().trim().min(1, "Sequence ID is required"),
  }),
  z.object({
    action: z.literal("PAUSE"),
    enrollmentId: z.string().trim().optional(),
  }),
  z.object({
    action: z.literal("RESUME"),
    enrollmentId: z.string().trim().optional(),
  }),
  z.object({
    action: z.literal("STOP"),
    enrollmentId: z.string().trim().optional(),
  }),
]);

export function formatCrmZodErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
