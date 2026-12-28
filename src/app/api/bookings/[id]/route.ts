import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmAdmin, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors } from "@/lib/crmValidation";
import {
  computeBookingStatus,
  serializeBooking,
  toUtcDate,
  updateBookingSchema,
} from "@/lib/bookingValidation";

const BOOKING_DETAIL_INCLUDE = {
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
    orderBy: [{ paidAt: "desc" as const }, { createdAt: "desc" as const }],
  },
  _count: { select: { payments: true } },
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id } = await params;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: BOOKING_DETAIL_INCLUDE,
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (!canAccessLead(auth.user, booking.lead)) {
      return NextResponse.json(
        { error: "Forbidden: booking is not assigned to you." },
        { status: 403 },
      );
    }

    return NextResponse.json({ booking: serializeBooking(booking) });
  } catch (err) {
    console.error("GET /api/bookings/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to load booking right now." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id } = await params;

  const body = await req.json().catch(() => null);
  const parsed = updateBookingSchema.safeParse(body);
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
    where: { id },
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

  const data = parsed.data;
  const nextTotalAmount =
    data.totalAmount !== undefined
      ? Math.round(data.totalAmount * 100) / 100
      : existing.totalAmount;

  let nextStatus = existing.status;
  if (data.status === "CANCELLED") {
    nextStatus = "CANCELLED";
  } else if (data.status !== undefined) {
    // Recalculate payment-driven status when un-cancelling or changing status
    nextStatus = computeBookingStatus(existing.paidAmount, nextTotalAmount);
  } else if (data.totalAmount !== undefined && existing.status !== "CANCELLED") {
    nextStatus = computeBookingStatus(existing.paidAmount, nextTotalAmount);
  }

  try {
    const updated = await prisma.booking.update({
      where: { id },
      data: {
        ...(data.packageSlug !== undefined && { packageSlug: data.packageSlug }),
        ...(data.packageTitle !== undefined && { packageTitle: data.packageTitle }),
        ...(data.destination !== undefined && { destination: data.destination }),
        ...(data.travelDate !== undefined && {
          travelDate: toUtcDate(data.travelDate),
        }),
        ...(data.travelersCount !== undefined && {
          travelersCount: data.travelersCount,
        }),
        ...(data.totalAmount !== undefined && { totalAmount: nextTotalAmount }),
        ...(data.notes !== undefined && { notes: data.notes }),
        status: nextStatus,
      },
      include: BOOKING_DETAIL_INCLUDE,
    });

    if (data.status === "CANCELLED" && existing.status !== "CANCELLED") {
      await prisma.leadActivity.create({
        data: {
          leadId: existing.leadId,
          userId: auth.user.id,
          activityType: "NOTE_ADDED",
          description: `Booking "${updated.packageTitle}" was cancelled.`,
        },
      });
    }

    revalidatePath("/crm/bookings");
    revalidatePath(`/crm/leads/${existing.leadId}`);
    revalidatePath("/crm");

    return NextResponse.json({ booking: serializeBooking(updated) });
  } catch (err) {
    console.error("PATCH /api/bookings/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to update booking right now." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await params;

  try {
    const existing = await prisma.booking.findUnique({
      where: { id },
      select: { id: true, leadId: true, packageTitle: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    await prisma.booking.delete({ where: { id } });

    await prisma.leadActivity.create({
      data: {
        leadId: existing.leadId,
        userId: auth.user.id,
        activityType: "NOTE_ADDED",
        description: `Booking "${existing.packageTitle}" was deleted by ${auth.user.name}.`,
      },
    });

    revalidatePath("/crm/bookings");
    revalidatePath(`/crm/leads/${existing.leadId}`);
    revalidatePath("/crm");

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("DELETE /api/bookings/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete booking right now." },
      { status: 500 },
    );
  }
}
