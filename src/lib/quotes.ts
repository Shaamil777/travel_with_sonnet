import { z } from "zod";
import type { Quote } from "@prisma/client";

export function isQuoteExpired(
  { status, validUntil }: Pick<Quote, "status" | "validUntil">,
  now = Date.now(),
) {
  return status !== "ACCEPTED" && (status === "EXPIRED" || validUntil.getTime() < now);
}

// Prisma Int maps to a signed 32-bit PostgreSQL integer. Prices are in rupees.
const maxInt = 2_147_483_647;
const amount = z.number().int().min(0).max(maxInt);

export const quotePricingFields = {
  pricePerPerson: amount,
  travelersCount: z.number().int().min(1).max(maxInt),
  discount: amount,
};

export const quotePricingSchema = z.object(quotePricingFields).transform((pricing, ctx) => {
  const subtotal = pricing.pricePerPerson * pricing.travelersCount;
  if (pricing.discount > subtotal) {
    ctx.addIssue({ code: "custom", path: ["discount"], message: "Discount cannot exceed subtotal" });
    return z.NEVER;
  }
  const totalAmount = subtotal - pricing.discount;
  if (!Number.isSafeInteger(subtotal) || totalAmount > maxInt) {
    ctx.addIssue({ code: "custom", path: ["pricePerPerson"], message: "Quote total is too large" });
    return z.NEVER;
  }
  return totalAmount;
});

export type QuotePricing = z.input<typeof quotePricingSchema>;

export function calculateQuoteTotal(pricePerPerson: number, travelersCount: number, discount = 0) {
  return quotePricingSchema.parse({ pricePerPerson, travelersCount, discount });
}
