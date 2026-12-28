import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import {
  computeBookingsSummary,
  serializeBooking,
} from "@/lib/bookingValidation";
import { BookingsWorkspace } from "@/components/crm/bookings/BookingsWorkspace";

export const instant = false;

export const metadata: Metadata = {
  title: "Bookings & Payments | CRM — Travel with Sonnet",
};

export default async function CrmBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ booking?: string }>;
}) {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login?next=/crm/bookings");

  const resolvedParams = await searchParams;
  const scopeWhere =
    user.role === "ADMIN" ? {} : { lead: { assignedToUserId: user.id } };

  const bookings = await prisma.booking.findMany({
    where: scopeWhere,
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
  });

  const summary = computeBookingsSummary(bookings);

  return (
    <BookingsWorkspace
      key={resolvedParams.booking ?? "list"}
      initialBookings={bookings.map(serializeBooking)}
      initialSummary={summary}
      initialOpenBookingId={resolvedParams.booking ?? null}
      isAdmin={user.role === "ADMIN"}
    />
  );
}
