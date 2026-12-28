import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors } from "@/lib/crmValidation";
import {
  bookingStatusEnum,
  computeBookingsSummary,
  createBookingSchema,
  formatInr,
  serializeBooking,
  toUtcDate,
} from "@/lib/bookingValidation";

export async function GET(req: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") ?? "").trim();
  const statusParam = (searchParams.get("status") ?? "").trim().toUpperCase();

  const scopeWhere: Prisma.BookingWhereInput =
    auth.user.role === "ADMIN"
      ? {}
      : { lead: { assignedToUserId: auth.user.id } };

  const filterWhere: Prisma.BookingWhereInput = { ...scopeWhere };

  if (statusParam && statusParam !== "ALL") {
    const parsedStatus = bookingStatusEnum.safeParse(statusParam);
    if (!parsedStatus.success) {
      return NextResponse.json(
        { error: "Invalid booking status filter." },
        { status: 400 },
      );
    }
    filterWhere.status = parsedStatus.data;
  }

  if (search) {
    filterWhere.OR = [
      { packageTitle: { contains: search, mode: "insensitive" } },
      { destination: { contains: search, mode: "insensitive" } },
      { lead: { name: { contains: search, mode: "insensitive" } } },
      { lead: { phone: { contains: search, mode: "insensitive" } } },
      { lead: { email: { contains: search, mode: "insensitive" } } },
    ];
  }

  try {
    const [bookings, allScopedForSummary] = await Promise.all([
      prisma.booking.findMany({
        where: filterWhere,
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
          _count: { select: { payments: true } },
        },
        orderBy: [{ travelDate: "asc" }, { createdAt: "desc" }],
      }),
      prisma.booking.findMany({
        where: scopeWhere,
        select: { status: true, totalAmount: true, paidAmount: true },
      }),
    ]);

    return NextResponse.json({
      bookings: bookings.map(serializeBooking),
      summary: computeBookingsSummary(allScopedForSummary),
    });
  } catch (err) {
    console.error("GET /api/bookings error:", err);
    return NextResponse.json(
      { error: "Unable to load bookings right now." },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatCrmZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const data = parsed.data;

  const lead = await prisma.lead.findUnique({
    where: { id: data.leadId },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      status: true,
      assignedToUserId: true,
    },
  });

  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json(
      { error: "Forbidden: lead is not assigned to you." },
      { status: 403 },
    );
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          leadId: lead.id,
          packageSlug: data.packageSlug,
          packageTitle: data.packageTitle,
          destination: data.destination,
          travelDate: toUtcDate(data.travelDate),
          travelersCount: data.travelersCount,
          totalAmount: Math.round(data.totalAmount * 100) / 100,
          paidAmount: 0,
          status: "CONFIRMED",
          notes: data.notes,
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
          _count: { select: { payments: true } },
        },
      });

      const shouldConvertLead =
        data.markLeadConverted && lead.status !== "CONVERTED";

      if (shouldConvertLead) {
        await tx.lead.update({
          where: { id: lead.id },
          data: { status: "CONVERTED" },
        });
        await tx.leadActivity.create({
          data: {
            leadId: lead.id,
            userId: auth.user.id,
            activityType: "STATUS_CHANGED",
            description: `Lead marked CONVERTED upon creating booking "${data.packageTitle}".`,
          },
        });
        created.lead.status = "CONVERTED";
      }

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          userId: auth.user.id,
          activityType: "NOTE_ADDED",
          description: `Booking created: "${data.packageTitle}" (${data.travelersCount} pax, ${formatInr(created.totalAmount)}, travel date ${data.travelDate}).`,
        },
      });

      return created;
    });

    revalidatePath("/crm/bookings");
    revalidatePath(`/crm/leads/${lead.id}`);
    revalidatePath("/crm/leads");
    revalidatePath("/crm");

    return NextResponse.json(
      { booking: serializeBooking(booking) },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/bookings error:", err);
    return NextResponse.json(
      { error: "Unable to create booking right now." },
      { status: 500 },
    );
  }
}
