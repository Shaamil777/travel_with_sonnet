"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  IndianRupee,
  Receipt,
  Trash2,
  X,
} from "lucide-react";
import {
  BOOKING_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  type BookingStatusValue,
} from "@/lib/crmConstants";
import {
  formatInr,
  type SerializedBooking,
} from "@/lib/bookingValidation";

interface BookingDetailModalProps {
  open: boolean;
  bookingId: string | null;
  fallbackBooking?: SerializedBooking | null;
  isAdmin: boolean;
  onClose: () => void;
  onRecordPayment: (booking: SerializedBooking) => void;
  onRequestCancel: (booking: SerializedBooking) => void;
  onRequestDelete: (booking: SerializedBooking) => void;
  refreshToken: number;
}

const STATUS_BADGE_STYLE: Record<BookingStatusValue, string> = {
  CONFIRMED: "bg-[var(--admin-info-bg)] text-[var(--admin-info)]",
  PARTIAL_PAID: "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
  PAID: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  CANCELLED: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
};

export function BookingDetailModal({
  open,
  bookingId,
  fallbackBooking,
  isAdmin,
  onClose,
  onRecordPayment,
  onRequestCancel,
  onRequestDelete,
  refreshToken,
}: BookingDetailModalProps) {
  const activeKey = open && bookingId ? `${bookingId}:${refreshToken}` : null;
  const [fetched, setFetched] = useState<{
    key: string;
    booking: SerializedBooking | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!activeKey || !bookingId) return;
    let active = true;

    fetch(`/api/bookings/${bookingId}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setFetched({
            key: activeKey,
            booking: null,
            error: data.error ?? "Unable to load booking details.",
          });
          return;
        }
        setFetched({
          key: activeKey,
          booking: data.booking as SerializedBooking,
          error: null,
        });
      })
      .catch(() => {
        if (!active) return;
        setFetched({
          key: activeKey,
          booking: null,
          error: "Network error while loading booking history.",
        });
      });

    return () => {
      active = false;
    };
  }, [activeKey, bookingId]);

  if (!open || !bookingId) return null;

  const isCurrent = fetched?.key === activeKey;
  const loading = !isCurrent;
  const error = isCurrent ? fetched.error : null;
  const booking = (isCurrent ? fetched.booking : null) ?? fallbackBooking ?? null;

  const pct =
    booking && booking.totalAmount > 0
      ? Math.min(100, Math.round((booking.paidAmount / booking.totalAmount) * 100))
      : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1829]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-[var(--admin-text)] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
                Booking &amp; Payment Ledger
              </p>
              {booking && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_BADGE_STYLE[booking.status]}`}
                >
                  {BOOKING_STATUS_LABEL[booking.status]}
                </span>
              )}
            </div>
            <h2
              id="booking-detail-title"
              className="truncate text-lg font-bold"
            >
              {booking?.packageTitle ?? "Loading booking..."}
            </h2>
            {booking && (
              <p className="text-xs text-[var(--admin-text-muted)]">
                Customer:{" "}
                <Link
                  href={`/crm/leads/${booking.lead.id}`}
                  className="font-semibold text-[var(--admin-primary)] hover:underline"
                >
                  {booking.lead.name}
                </Link>{" "}
                · {booking.lead.phone} · {booking.destination}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-creme)] hover:text-[var(--admin-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--admin-danger)]"
          >
            {error}
          </div>
        )}

        {booking && (
          <div className="mt-4 space-y-5">
            {/* Summary grid */}
            <div className="grid grid-cols-2 gap-3 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] p-3.5 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
                  Travel Date
                </p>
                <p className="mt-0.5 font-bold tabular-nums">
                  {booking.travelDate}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
                  Travelers
                </p>
                <p className="mt-0.5 font-bold">{booking.travelersCount} pax</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
                  Paid / Total
                </p>
                <p className="mt-0.5 font-bold tabular-nums">
                  {formatInr(booking.paidAmount)} /{" "}
                  {formatInr(booking.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
                  Balance
                </p>
                <p className="mt-0.5 font-bold tabular-nums text-[var(--admin-danger)]">
                  {formatInr(booking.balanceAmount)}
                </p>
              </div>
            </div>

            {/* Payment progress bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
                <span>Collection Progress</span>
                <span className="font-semibold tabular-nums text-[var(--admin-text)]">
                  {pct}% collected
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    booking.status === "PAID"
                      ? "bg-[var(--admin-success)]"
                      : booking.status === "CANCELLED"
                        ? "bg-[var(--admin-danger)]"
                        : "bg-[var(--admin-primary)]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {booking.notes && (
              <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-bg)] p-3 text-xs">
                <p className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">
                  Booking Notes
                </p>
                <p className="mt-1 break-words text-[var(--admin-text)]">
                  {booking.notes}
                </p>
              </div>
            )}

            {/* Action row */}
            <div className="flex flex-wrap gap-2">
              {booking.status !== "CANCELLED" && (
                <button
                  type="button"
                  onClick={() => onRecordPayment(booking)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--admin-primary-hover)]"
                >
                  <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                  Record Payment
                </button>
              )}
              {booking.status !== "CANCELLED" && (
                <button
                  type="button"
                  onClick={() => onRequestCancel(booking)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-warning)]/40 bg-[var(--admin-warning-bg)] px-3 py-2 text-xs font-semibold text-[var(--admin-warning)] hover:border-[var(--admin-warning)]"
                >
                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel Booking
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onRequestDelete(booking)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-surface)] px-3 py-2 text-xs font-semibold text-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)] sm:ml-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete Booking
                </button>
              )}
            </div>

            {/* Payment history ledger */}
            <div className="space-y-3 border-t border-[var(--admin-border)] pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                Payment History ({booking.payments?.length ?? booking.paymentCount})
              </h3>

              {loading && !booking.payments ? (
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Loading payment history...
                </p>
              ) : !booking.payments || booking.payments.length === 0 ? (
                <div className="rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] px-4 py-6 text-center text-xs text-[var(--admin-text-muted)]">
                  No payments recorded yet. Click{" "}
                  <strong>Record Payment</strong> to log an advance or installment.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {booking.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-bg)] p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold tabular-nums text-[var(--admin-success)]">
                          + {formatInr(payment.amount)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[var(--admin-primary-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--admin-primary)]">
                            {PAYMENT_METHOD_LABEL[payment.method]}
                          </span>
                          <span className="tabular-nums text-[11px] text-[var(--admin-text-muted)]">
                            {payment.paidAt}
                          </span>
                        </div>
                      </div>
                      {(payment.referenceNo || payment.notes) && (
                        <div className="mt-1.5 space-y-0.5 text-[11px] text-[var(--admin-text)]">
                          {payment.referenceNo && (
                            <p className="break-all">
                              Ref / UTR:{" "}
                              <code className="rounded bg-[var(--admin-surface-creme)] px-1 py-0.5">
                                {payment.referenceNo}
                              </code>
                            </p>
                          )}
                          {payment.notes && (
                            <p className="break-words text-[var(--admin-text-muted)]">
                              {payment.notes}
                            </p>
                          )}
                        </div>
                      )}
                      <p className="mt-1 text-[10px] text-[var(--admin-text-muted)]">
                        Recorded by {payment.recordedByName}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
