"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Eye,
  IndianRupee,
  Search,
  TicketCheck,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import {
  BOOKING_STATUSES,
  BOOKING_STATUS_LABEL,
  type BookingStatusValue,
} from "@/lib/crmConstants";
import {
  formatInr,
  type BookingsSummary,
  type SerializedBooking,
} from "@/lib/bookingValidation";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RecordPaymentModal } from "@/components/crm/bookings/RecordPaymentModal";
import { BookingDetailModal } from "@/components/crm/bookings/BookingDetailModal";

interface BookingsWorkspaceProps {
  initialBookings: SerializedBooking[];
  initialSummary: BookingsSummary;
  initialOpenBookingId?: string | null;
  isAdmin: boolean;
}

const STATUS_BADGE_STYLE: Record<BookingStatusValue, string> = {
  CONFIRMED: "bg-[var(--admin-info-bg)] text-[var(--admin-info)]",
  PARTIAL_PAID: "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
  PAID: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  CANCELLED: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
};

export function BookingsWorkspace({
  initialBookings,
  initialSummary,
  initialOpenBookingId = null,
  isAdmin,
}: BookingsWorkspaceProps) {
  const router = useRouter();
  const [bookings, setBookings] = useState<SerializedBooking[]>(initialBookings);
  const [summary, setSummary] = useState<BookingsSummary>(initialSummary);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [paymentTarget, setPaymentTarget] = useState<SerializedBooking | null>(null);
  const [detailBookingId, setDetailBookingId] = useState<string | null>(
    initialOpenBookingId,
  );
  const [detailRefreshToken, setDetailRefreshToken] = useState(0);

  const [cancelTarget, setCancelTarget] = useState<SerializedBooking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SerializedBooking | null>(null);

  const [loadingList, setLoadingList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fetchSeqRef = useRef(0);
  const busyRef = useRef(false);

  // Always pull fresh bookings on mount so client-side navigation from
  // "Convert to Booking" (or sidebar) never shows a stale router-cached list.
  useEffect(() => {
    let active = true;
    const seq = fetchSeqRef.current;
    fetch("/api/bookings", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (!active || !data || seq !== fetchSeqRef.current) return;
        if (Array.isArray(data.bookings)) {
          setBookings(data.bookings as SerializedBooking[]);
        }
        if (data.summary) {
          setSummary(data.summary as BookingsSummary);
        }
      })
      .catch(() => {
        // Keep SSR initial data on transient network failure
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchBookings = useCallback(
    async (nextSearch: string, nextStatus: string) => {
      const seq = ++fetchSeqRef.current;
      setLoadingList(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (nextSearch.trim()) params.set("search", nextSearch.trim());
        if (nextStatus && nextStatus !== "ALL") params.set("status", nextStatus);
        const query = params.toString();
        const res = await fetch(`/api/bookings${query ? `?${query}` : ""}`, {
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (seq !== fetchSeqRef.current) return;
        if (!res.ok) {
          setError(data.error ?? "Unable to load bookings.");
          return;
        }
        setBookings(data.bookings as SerializedBooking[]);
        setSummary(data.summary as BookingsSummary);
      } catch {
        if (seq !== fetchSeqRef.current) return;
        setError("Network error while loading bookings.");
      } finally {
        if (seq === fetchSeqRef.current) setLoadingList(false);
      }
    },
    [],
  );

  const handleSearchSubmit = () => {
    void fetchBookings(search, statusFilter);
  };

  const handleStatusChange = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    void fetchBookings(search, nextStatus);
  };

  const handlePaymentRecorded = (payload: {
    booking: SerializedBooking;
  }) => {
    setNotice(
      `Payment recorded for "${payload.booking.lead.name}". Status is now ${BOOKING_STATUS_LABEL[payload.booking.status]}.`,
    );
    setDetailRefreshToken((n) => n + 1);
    void fetchBookings(search, statusFilter);
    router.refresh();
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to cancel booking.");
        return;
      }
      setNotice(`Booking "${cancelTarget.packageTitle}" was cancelled.`);
      setCancelTarget(null);
      setDetailRefreshToken((n) => n + 1);
      void fetchBookings(search, statusFilter);
      router.refresh();
    } catch {
      setError("Network error while cancelling booking.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !isAdmin || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/bookings/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to delete booking.");
        return;
      }
      setNotice(`Deleted booking "${deleteTarget.packageTitle}".`);
      if (detailBookingId === deleteTarget.id) setDetailBookingId(null);
      setDeleteTarget(null);
      void fetchBookings(search, statusFilter);
      router.refresh();
    } catch {
      setError("Network error while deleting booking.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const activeDetailFallback = detailBookingId
    ? bookings.find((b) => b.id === detailBookingId) ?? null
    : null;

  const getProgressPct = (b: SerializedBooking) =>
    b.totalAmount > 0
      ? Math.min(100, Math.round((b.paidAmount / b.totalAmount) * 100))
      : 0;

  return (
    <div className="min-w-0 max-w-full space-y-6 text-[var(--admin-text)]">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--admin-border)] pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
            03 / Bookings &amp; Payment Ledger
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Confirmed Bookings
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Track travel dates, travelers, manual installments, and pending balances.
          </p>
        </div>
        <Link
          href="/crm/leads?status=CONVERTED"
          className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)]"
        >
          <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Convert a Lead
        </Link>
      </div>

      {/* Feedback alerts */}
      {error && (
        <div
          role="alert"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] px-4 py-3 text-xs font-semibold text-[var(--admin-danger)]"
        >
          {error}
        </div>
      )}
      {notice && !error && (
        <div
          role="status"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-success)]/40 bg-[var(--admin-success-bg)] px-4 py-3 text-xs font-medium text-[var(--admin-success)]"
        >
          {notice}
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm" className="min-w-0">
          <CardContent className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                Total Bookings
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums">
                {summary.totalCount}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                {summary.activeCount} active
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]">
              <TicketCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="min-w-0">
          <CardContent className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                Total Revenue
              </p>
              <p className="mt-1.5 truncate text-2xl font-bold tabular-nums">
                {formatInr(summary.totalRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                Active bookings value
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="min-w-0">
          <CardContent className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                Collected Amount
              </p>
              <p className="mt-1.5 truncate text-2xl font-bold tabular-nums text-[var(--admin-success)]">
                {formatInr(summary.totalCollected)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                Manual ledger total
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--admin-success-bg)] text-[var(--admin-success)]">
              <IndianRupee className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card
          size="sm"
          className={`min-w-0 ${
            summary.totalPending > 0
              ? "border-[var(--admin-danger)]/35 bg-[var(--admin-danger-bg)]/45"
              : ""
          }`}
        >
          <CardContent className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className={`text-[11px] font-semibold uppercase tracking-wide ${
                  summary.totalPending > 0
                    ? "text-[var(--admin-danger)]"
                    : "text-[var(--admin-text-muted)]"
                }`}
              >
                Pending Balance
              </p>
              <p
                className={`mt-1.5 truncate text-2xl font-bold tabular-nums ${
                  summary.totalPending > 0
                    ? "text-[var(--admin-danger)]"
                    : "text-[var(--admin-text)]"
                }`}
              >
                {formatInr(summary.totalPending)}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                {summary.totalPending > 0 ? "Awaiting installments" : "Fully collected"}
              </p>
            </div>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                summary.totalPending > 0
                  ? "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]"
                  : "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]"
              }`}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card size="sm" className="min-w-0 overflow-visible">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--admin-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search bookings"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSearchSubmit();
                }
              }}
              placeholder="Search customer, phone, package, or destination..."
              className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] py-2 pr-3 pl-8 text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <AdminSelect
              ariaLabel="Filter bookings by status"
              value={statusFilter}
              onChange={handleStatusChange}
              className="w-full min-w-[160px] sm:w-44"
              options={[
                { value: "ALL", label: "All Statuses" },
                ...BOOKING_STATUSES.map((s) => ({
                  value: s.value,
                  label: s.label,
                })),
              ]}
            />
            <button
              type="button"
              disabled={loadingList}
              onClick={handleSearchSubmit}
              className="w-full rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--admin-primary-hover)] disabled:opacity-50 sm:w-auto"
            >
              {loadingList ? "Loading..." : "Search"}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Desktop Table (md and up) */}
      <Card className="hidden min-w-0 md:flex">
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle>Bookings Directory</CardTitle>
          <CardDescription>
            Showing {bookings.length} booking(s)
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[11px] uppercase tracking-wide text-[var(--admin-text-muted)]">
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Package / Destination</th>
                <th className="px-4 py-3 font-semibold">Travel Date</th>
                <th className="px-4 py-3 font-semibold">Pax</th>
                <th className="px-4 py-3 font-semibold">Payment Progress</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {bookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-xs text-[var(--admin-text-muted)]"
                  >
                    No bookings found. Open any lead and click{" "}
                    <strong>Convert to Booking</strong> to create your first booking.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const pct = getProgressPct(b);
                  return (
                    <tr
                      key={b.id}
                      className="transition-colors hover:bg-[var(--admin-bg)]"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/crm/leads/${b.lead.id}`}
                          className="font-semibold text-[var(--admin-text)] hover:text-[var(--admin-primary)] hover:underline"
                        >
                          {b.lead.name}
                        </Link>
                        <p className="text-[11px] text-[var(--admin-text-muted)]">
                          {b.lead.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[var(--admin-text)]">
                          {b.packageTitle}
                        </p>
                        <p className="text-[11px] text-[var(--admin-text-muted)]">
                          {b.destination}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-[var(--admin-text)]">
                        {b.travelDate}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">
                        {b.travelersCount}
                      </td>
                      <td className="min-w-[170px] px-4 py-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                            <span className="font-semibold text-[var(--admin-success)]">
                              {formatInr(b.paidAmount)}
                            </span>
                            <span className="text-[var(--admin-text-muted)]">
                              / {formatInr(b.totalAmount)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                            <div
                              className={`h-full rounded-full ${
                                b.status === "PAID"
                                  ? "bg-[var(--admin-success)]"
                                  : b.status === "CANCELLED"
                                    ? "bg-[var(--admin-danger)]"
                                    : "bg-[var(--admin-primary)]"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-[var(--admin-text-muted)]">
                            Bal: {formatInr(b.balanceAmount)} · {b.paymentCount}{" "}
                            payment(s)
                          </p>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_BADGE_STYLE[b.status]}`}
                        >
                          {BOOKING_STATUS_LABEL[b.status]}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {b.status !== "CANCELLED" && (
                            <button
                              type="button"
                              onClick={() => setPaymentTarget(b)}
                              className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--admin-primary-hover)]"
                            >
                              <IndianRupee
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailBookingId(b.id)}
                            className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--admin-text)] hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            History
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              aria-label={`Delete booking ${b.packageTitle}`}
                              onClick={() => setDeleteTarget(b)}
                              className="inline-flex items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/35 bg-[var(--admin-surface)] p-1.5 text-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Mobile Stacked Cards (below md) */}
      <div className="space-y-3 md:hidden">
        <p className="text-xs font-medium text-[var(--admin-text-muted)]">
          Showing {bookings.length} booking(s)
        </p>

        {bookings.length === 0 ? (
          <Card size="sm">
            <CardContent className="py-8 text-center text-xs text-[var(--admin-text-muted)]">
              No bookings found. Open a lead and tap{" "}
              <strong>Convert to Booking</strong> to create one.
            </CardContent>
          </Card>
        ) : (
          bookings.map((b) => {
            const pct = getProgressPct(b);
            return (
              <Card key={b.id} size="sm" className="min-w-0 w-full">
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/crm/leads/${b.lead.id}`}
                        className="block truncate text-sm font-semibold text-[var(--admin-text)] hover:text-[var(--admin-primary)]"
                      >
                        {b.lead.name}
                      </Link>
                      <p className="truncate text-[11px] font-medium text-[var(--admin-text-muted)]">
                        {b.packageTitle}
                      </p>
                      <p className="truncate text-[11px] text-[var(--admin-text-muted)]">
                        {b.destination}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_BADGE_STYLE[b.status]}`}
                    >
                      {BOOKING_STATUS_LABEL[b.status]}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-surface-creme)] px-3 py-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3 w-3 text-[var(--admin-primary)]" aria-hidden="true" />
                      {b.travelDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-[var(--admin-primary)]" aria-hidden="true" />
                      {b.travelersCount} pax
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span>
                        Paid:{" "}
                        <strong className="text-[var(--admin-success)]">
                          {formatInr(b.paidAmount)}
                        </strong>
                      </span>
                      <span className="text-[var(--admin-text-muted)]">
                        Total: {formatInr(b.totalAmount)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                      <div
                        className={`h-full rounded-full ${
                          b.status === "PAID"
                            ? "bg-[var(--admin-success)]"
                            : b.status === "CANCELLED"
                              ? "bg-[var(--admin-danger)]"
                              : "bg-[var(--admin-primary)]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)]">
                      Balance:{" "}
                      <strong className="text-[var(--admin-danger)]">
                        {formatInr(b.balanceAmount)}
                      </strong>{" "}
                      · {b.paymentCount} payment(s)
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {b.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => setPaymentTarget(b)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-2 text-[11px] font-semibold text-white hover:bg-[var(--admin-primary-hover)]"
                      >
                        <IndianRupee className="h-3 w-3" aria-hidden="true" />
                        Record Payment
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailBookingId(b.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-[11px] font-semibold text-[var(--admin-text)] hover:border-[var(--admin-primary)]"
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      History
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Booking Detail & Payment History Modal */}
      <BookingDetailModal
        open={Boolean(detailBookingId)}
        bookingId={detailBookingId}
        fallbackBooking={activeDetailFallback}
        isAdmin={isAdmin}
        onClose={() => setDetailBookingId(null)}
        onRecordPayment={(b) => setPaymentTarget(b)}
        onRequestCancel={(b) => setCancelTarget(b)}
        onRequestDelete={(b) => setDeleteTarget(b)}
        refreshToken={detailRefreshToken}
      />

      {/* Record Payment Modal (rendered after detail modal with z-[60] so it always stays on top) */}
      <RecordPaymentModal
        open={Boolean(paymentTarget)}
        booking={paymentTarget}
        onClose={() => setPaymentTarget(null)}
        onRecorded={handlePaymentRecorded}
      />

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking?"
        message={`Mark "${cancelTarget?.packageTitle ?? "booking"}" for ${cancelTarget?.lead.name ?? "customer"} as CANCELLED? Payment history will be preserved.`}
        confirmLabel="Cancel Booking"
        danger
        busy={busy}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
      />

      {/* Delete Confirmation Modal (Admin Only) */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Booking?"
        message={`Permanently delete "${deleteTarget?.packageTitle ?? "booking"}" and all of its recorded payment ledger entries?`}
        confirmLabel="Delete Booking"
        danger
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
