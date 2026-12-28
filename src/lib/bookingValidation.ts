import { z } from "zod";
import type {
  Booking,
  BookingPayment,
  BookingStatus,
  PaymentMethod,
} from "@prisma/client";

export const bookingStatusEnum = z.enum([
  "CONFIRMED",
  "PARTIAL_PAID",
  "PAID",
  "CANCELLED",
]);

export const paymentMethodEnum = z.enum([
  "UPI",
  "BANK_TRANSFER",
  "CASH",
  "CARD",
]);

const isoDateString = z
  .string()
  .trim()
  .refine(
    (v) => /^\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v)),
    "Enter a valid date in YYYY-MM-DD format",
  );

export const createBookingSchema = z.object({
  leadId: z.string().trim().min(1, "Lead ID is required."),
  packageSlug: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  packageTitle: z
    .string()
    .trim()
    .min(2, "Package title must be at least 2 characters.")
    .max(200),
  destination: z
    .string()
    .trim()
    .min(2, "Destination must be at least 2 characters.")
    .max(200),
  travelDate: isoDateString,
  travelersCount: z.coerce
    .number()
    .int("Travelers count must be a whole number.")
    .min(1, "At least 1 traveler is required.")
    .max(200, "Maximum 200 travelers per booking."),
  totalAmount: z.coerce
    .number()
    .positive("Total amount must be greater than 0.")
    .max(100_000_000, "Total amount is unrealistically large."),
  notes: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  markLeadConverted: z.boolean().optional().default(true),
});

export const updateBookingSchema = z.object({
  packageSlug: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v ? v : null)),
  packageTitle: z
    .string()
    .trim()
    .min(2, "Package title must be at least 2 characters.")
    .max(200)
    .optional(),
  destination: z
    .string()
    .trim()
    .min(2, "Destination must be at least 2 characters.")
    .max(200)
    .optional(),
  travelDate: isoDateString.optional(),
  travelersCount: z.coerce
    .number()
    .int("Travelers count must be a whole number.")
    .min(1, "At least 1 traveler is required.")
    .max(200, "Maximum 200 travelers per booking.")
    .optional(),
  totalAmount: z.coerce
    .number()
    .positive("Total amount must be greater than 0.")
    .max(100_000_000, "Total amount is unrealistically large.")
    .optional(),
  status: bookingStatusEnum.optional(),
  notes: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v ? v : null)),
});

export const recordPaymentSchema = z.object({
  amount: z.coerce
    .number()
    .positive("Payment amount must be greater than 0.")
    .max(100_000_000, "Payment amount is unrealistically large."),
  method: paymentMethodEnum,
  referenceNo: z
    .string()
    .trim()
    .max(120)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  notes: z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
  paidAt: isoDateString.optional(),
});

/**
 * Calculates booking status from authoritative paid/total amounts.
 * paidAmount <= 0              -> CONFIRMED
 * 0 < paidAmount < totalAmount -> PARTIAL_PAID
 * paidAmount >= totalAmount    -> PAID
 */
export function computeBookingStatus(
  paidAmount: number,
  totalAmount: number,
): Exclude<BookingStatus, "CANCELLED"> {
  const paid = Math.round(paidAmount * 100) / 100;
  const total = Math.round(totalAmount * 100) / 100;
  if (paid <= 0) return "CONFIRMED";
  if (paid < total) return "PARTIAL_PAID";
  return "PAID";
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function toUtcDate(dateStr: string): Date {
  return new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`);
}

export interface SerializedBookingLead {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  assignedToUserId: string | null;
}

export interface SerializedBookingPayment {
  id: string;
  bookingId: string;
  amount: number;
  method: PaymentMethod;
  referenceNo: string | null;
  notes: string | null;
  paidAt: string;
  recordedById: string;
  recordedByName: string;
  createdAt: string;
}

export interface SerializedBooking {
  id: string;
  leadId: string;
  packageSlug: string | null;
  packageTitle: string;
  destination: string;
  travelDate: string;
  travelersCount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: BookingStatus;
  notes: string | null;
  paymentCount: number;
  createdAt: string;
  updatedAt: string;
  lead: SerializedBookingLead;
  payments?: SerializedBookingPayment[];
}

export interface BookingsSummary {
  totalRevenue: number;
  totalCollected: number;
  totalPending: number;
  activeCount: number;
  totalCount: number;
}

export function serializeBookingPayment(
  payment: BookingPayment & { recordedBy?: { name: string } | null },
): SerializedBookingPayment {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    amount: payment.amount,
    method: payment.method,
    referenceNo: payment.referenceNo,
    notes: payment.notes,
    paidAt: payment.paidAt.toISOString().slice(0, 10),
    recordedById: payment.recordedById,
    recordedByName: payment.recordedBy?.name ?? "CRM User",
    createdAt: payment.createdAt.toISOString(),
  };
}

export function serializeBooking(
  booking: Booking & {
    lead: SerializedBookingLead;
    _count?: { payments: number };
    payments?: (BookingPayment & { recordedBy?: { name: string } | null })[];
  },
): SerializedBooking {
  const balance = Math.max(
    0,
    Math.round((booking.totalAmount - booking.paidAmount) * 100) / 100,
  );
  const base: SerializedBooking = {
    id: booking.id,
    leadId: booking.leadId,
    packageSlug: booking.packageSlug,
    packageTitle: booking.packageTitle,
    destination: booking.destination,
    travelDate: booking.travelDate.toISOString().slice(0, 10),
    travelersCount: booking.travelersCount,
    totalAmount: booking.totalAmount,
    paidAmount: booking.paidAmount,
    balanceAmount: booking.status === "CANCELLED" ? 0 : balance,
    status: booking.status,
    notes: booking.notes,
    paymentCount:
      booking._count?.payments ?? booking.payments?.length ?? 0,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    lead: booking.lead,
  };

  if (booking.payments) {
    base.payments = booking.payments.map(serializeBookingPayment);
  }

  return base;
}

export function computeBookingsSummary(
  bookings: Pick<Booking, "status" | "totalAmount" | "paidAmount">[],
): BookingsSummary {
  let totalRevenue = 0;
  let totalCollected = 0;
  let totalPending = 0;
  let activeCount = 0;

  for (const b of bookings) {
    if (b.status === "CANCELLED") continue;
    activeCount++;
    totalRevenue += b.totalAmount;
    totalCollected += b.paidAmount;
    totalPending += Math.max(0, b.totalAmount - b.paidAmount);
  }

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalCollected: Math.round(totalCollected * 100) / 100,
    totalPending: Math.round(totalPending * 100) / 100,
    activeCount,
    totalCount: bookings.length,
  };
}
