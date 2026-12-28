"use client";

import { useRef, useState, type FormEvent } from "react";
import { IndianRupee, X } from "lucide-react";
import {
  PAYMENT_METHODS,
  type PaymentMethodValue,
} from "@/lib/crmConstants";
import {
  formatInr,
  type SerializedBooking,
  type SerializedBookingPayment,
} from "@/lib/bookingValidation";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";

interface RecordPaymentModalProps {
  open: boolean;
  booking: SerializedBooking | null;
  onClose: () => void;
  onRecorded: (payload: {
    payment: SerializedBookingPayment;
    booking: SerializedBooking;
  }) => void;
}

const INPUT_CLASS =
  "w-full min-w-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15";

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RecordPaymentModal({
  open,
  booking,
  onClose,
  onRecorded,
}: RecordPaymentModalProps) {
  if (!open || !booking) return null;

  return (
    <RecordPaymentModalBody
      key={`${booking.id}-${booking.paidAmount}-${booking.totalAmount}`}
      booking={booking}
      onClose={onClose}
      onRecorded={onRecorded}
    />
  );
}

function RecordPaymentModalBody({
  booking,
  onClose,
  onRecorded,
}: {
  booking: SerializedBooking;
  onClose: () => void;
  onRecorded: RecordPaymentModalProps["onRecorded"];
}) {
  const [amount, setAmount] = useState(
    booking.balanceAmount > 0 ? String(booking.balanceAmount) : "",
  );
  const [method, setMethod] = useState<PaymentMethodValue>("UPI");
  const [referenceNo, setReferenceNo] = useState("");
  const [paidAt, setPaidAt] = useState(() => getTodayIso());
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid payment amount greater than 0.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          method,
          referenceNo: referenceNo.trim() || null,
          notes: notes.trim() || null,
          paidAt: paidAt || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to record payment.");
        return;
      }

      onRecorded({
        payment: data.payment as SerializedBookingPayment,
        booking: data.booking as SerializedBooking,
      });
      onClose();
    } catch {
      setError("Network error while recording payment. Please try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-payment-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f1829]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-[var(--admin-text)] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
              Record Manual Payment
            </p>
            <h2
              id="record-payment-title"
              className="mt-0.5 truncate text-base font-bold"
            >
              {booking.lead.name}
            </h2>
            <p className="truncate text-xs text-[var(--admin-text-muted)]">
              {booking.packageTitle}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            disabled={busy}
            onClick={onClose}
            className="rounded-md p-1 text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-creme)] hover:text-[var(--admin-text)] disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Balance snapshot */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] p-3 text-center text-xs">
          <div>
            <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
              Total
            </p>
            <p className="font-bold tabular-nums">
              {formatInr(booking.totalAmount)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
              Paid
            </p>
            <p className="font-bold tabular-nums text-[var(--admin-success)]">
              {formatInr(booking.paidAmount)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-[var(--admin-text-muted)]">
              Balance
            </p>
            <p className="font-bold tabular-nums text-[var(--admin-danger)]">
              {formatInr(booking.balanceAmount)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--admin-danger)]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="pay-amount"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
            >
              Amount Received (INR ₹) *
            </label>
            <input
              id="pay-amount"
              type="number"
              min={1}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 15000"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pay-method"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
              >
                Payment Method *
              </label>
              <AdminSelect
                id="pay-method"
                value={method}
                onChange={(v) => setMethod(v as PaymentMethodValue)}
                options={PAYMENT_METHODS.map((m) => ({
                  value: m.value,
                  label: m.label,
                }))}
              />
            </div>
            <div>
              <label
                htmlFor="pay-date"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
              >
                Payment Date *
              </label>
              <AdminDatePicker
                id="pay-date"
                ariaLabel="Payment date"
                value={paidAt}
                onChange={setPaidAt}
                placeholder="Select date"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pay-ref"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
            >
              UTR / Transaction ID (Optional)
            </label>
            <input
              id="pay-ref"
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g., UTR123456789"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="pay-notes"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
            >
              Notes (Optional)
            </label>
            <textarea
              id="pay-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Advance deposit, 2nd installment, etc."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--admin-border)] pt-3">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2 text-xs font-semibold text-[var(--admin-text)] hover:border-[var(--admin-primary)] disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
            >
              <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? "Recording..." : "Save Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
