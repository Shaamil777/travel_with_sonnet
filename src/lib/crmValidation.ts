import { z } from "zod";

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
