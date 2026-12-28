import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors } from "@/lib/crmValidation";
import {
  computeBookingStatus,
  formatInr,
  recordPaymentSchema,
  serializeBooking,
  serializeBookingPayment,
  toUtcDate,
} from "@/lib/bookingValidation";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id: bookingId } = await params;

  const body = await req.json().catch(() => null);
  const parsed = recordPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatCrmZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      lead: { select: { id: true, assignedToUserId: true } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (!canAccessLead(auth.user, existing.lead)) {
    return NextResponse.json(
      { error: "Forbidden: booking is not assigned to you." },
      { status: 403 },
    );
  }

  if (existing.status === "CANCELLED") {
    return NextResponse.json(
      { error: "Cannot record a payment for a cancelled booking." },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const roundedAmount = Math.round(data.amount * 100) / 100;
  const paidAtDate = data.paidAt ? toUtcDate(data.paidAt) : new Date();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.bookingPayment.create({
        data: {
          bookingId: existing.id,
          amount: roundedAmount,
          method: data.method,
          referenceNo: data.referenceNo,
          notes: data.notes,
          paidAt: paidAtDate,
          recordedById: auth.user.id,
        },
        include: {
          recordedBy: { select: { name: true } },
        },
      });

      const aggregate = await tx.bookingPayment.aggregate({
        where: { bookingId: existing.id },
        _sum: { amount: true },
      });

      const paidAmount =
        Math.round((aggregate._sum.amount ?? 0) * 100) / 100;
      const nextStatus = computeBookingStatus(paidAmount, existing.totalAmount);

      const updatedBooking = await tx.booking.update({
        where: { id: existing.id },
        data: {
          paidAmount,
          status: nextStatus,
        },
        include: {
          lead: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              status: true,
              assignedToUserId: true,
            },
          },
          payments: {
            include: { recordedBy: { select: { name: true } } },
            orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
          },
          _count: { select: { payments: true } },
        },
      });

      const refText = data.referenceNo ? ` (Ref: ${data.referenceNo})` : "";
      await tx.leadActivity.create({
        data: {
          leadId: existing.leadId,
          userId: auth.user.id,
          activityType: "NOTE_ADDED",
          description: `Payment recorded for "${existing.packageTitle}": ${formatInr(roundedAmount)} via ${data.method}${refText}. Status is now ${nextStatus}.`,
        },
      });

      return { payment, updatedBooking };
    });

    revalidatePath("/crm/bookings");
    revalidatePath(`/crm/leads/${existing.leadId}`);
    revalidatePath("/crm");

    return NextResponse.json(
      {
        payment: serializeBookingPayment(result.payment),
        booking: serializeBooking(result.updatedBooking),
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/bookings/[id]/payments error:", err);
    return NextResponse.json(
      { error: "Unable to record payment right now." },
      { status: 500 },
    );
  }
}
