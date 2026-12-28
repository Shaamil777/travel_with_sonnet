"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, TicketCheck, X } from "lucide-react";
import type { CrmLeadRecord } from "@/data/crm";
import type { SerializedBooking } from "@/lib/bookingValidation";
import { formatInr } from "@/lib/bookingValidation";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { PackageDestinationPicker } from "@/components/shared/PackageDestinationPicker";

interface ConvertToBookingModalProps {
  open: boolean;
  lead: Pick<
    CrmLeadRecord,
    "id" | "name" | "phone" | "destination" | "numTravelers" | "status"
  >;
  onClose: () => void;
  onCreated?: (booking: SerializedBooking) => void;
}

const INPUT_CLASS =
  "w-full min-w-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15";

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ConvertToBookingModal({
  open,
  lead,
  onClose,
  onCreated,
}: ConvertToBookingModalProps) {
  if (!open) return null;

  return (
    <ConvertToBookingModalBody
      key={`${lead.id}-${lead.destination}-${lead.numTravelers ?? ""}-${lead.status}`}
      lead={lead}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}

function ConvertToBookingModalBody({
  lead,
  onClose,
  onCreated,
}: Omit<ConvertToBookingModalProps, "open">) {
  const [packageTitle, setPackageTitle] = useState(lead.destination || "");
  const [destination, setDestination] = useState(lead.destination || "");
  const [travelDate, setTravelDate] = useState(() => getTodayIso());
  const [travelersCount, setTravelersCount] = useState(
    lead.numTravelers ? String(lead.numTravelers) : "1",
  );
  const [totalAmount, setTotalAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [markLeadConverted, setMarkLeadConverted] = useState(
    lead.status !== "CONVERTED",
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] =
    useState<SerializedBooking | null>(null);
  const busyRef = useRef(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);

    const parsedPax = Number(travelersCount);
    const parsedTotal = Number(totalAmount);

    if (packageTitle.trim().length < 2) {
      setError("Enter a package title (at least 2 characters).");
      return;
    }
    if (destination.trim().length < 2) {
      setError("Select or enter a destination.");
      return;
    }
    if (!travelDate) {
      setError("Select a travel date.");
      return;
    }
    if (!Number.isInteger(parsedPax) || parsedPax < 1) {
      setError("Travelers count must be at least 1.");
      return;
    }
    if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
      setError("Enter a valid total booking amount greater than 0.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          packageTitle: packageTitle.trim(),
          destination: destination.trim(),
          travelDate,
          travelersCount: parsedPax,
          totalAmount: parsedTotal,
          notes: notes.trim() || null,
          markLeadConverted,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to create booking.");
        return;
      }

      const booking = data.booking as SerializedBooking;
      setCreatedBooking(booking);
      onCreated?.(booking);
    } catch {
      setError("Network error while creating booking. Please try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="convert-booking-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1829]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 text-[var(--admin-text)] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
              Convert Lead to Booking
            </p>
            <h2 id="convert-booking-title" className="mt-0.5 text-lg font-bold">
              {lead.name}
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {lead.phone}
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

        {createdBooking ? (
          <div className="space-y-4 pt-5 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--admin-success-bg)] text-[var(--admin-success)]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                Booking Created!
              </h3>
              <p className="mt-1 text-xs text-[var(--admin-text-muted)]">
                {createdBooking.packageTitle} · {createdBooking.travelersCount}{" "}
                traveler(s) · {formatInr(createdBooking.totalAmount)}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href="/crm/bookings"
                prefetch={false}
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--admin-primary-hover)]"
              >
                View in Bookings
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2 text-xs font-semibold text-[var(--admin-text)] hover:border-[var(--admin-primary)]"
              >
                Stay on Lead
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--admin-danger)]"
              >
                {error}
              </div>
            )}

            <PackageDestinationPicker
              id="booking-dest"
              label="Destination / Package *"
              variant="admin"
              value={destination}
              onChange={(val) => {
                setDestination(val);
                if (!packageTitle || packageTitle === destination) {
                  setPackageTitle(val);
                }
              }}
            />

            <div>
              <label
                htmlFor="booking-package-title"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
              >
                Package Title *
              </label>
              <input
                id="booking-package-title"
                type="text"
                value={packageTitle}
                onChange={(e) => setPackageTitle(e.target.value)}
                placeholder="e.g., Meghalaya Signature 6D/5N"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-travel-date"
                  className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                >
                  Travel Date *
                </label>
                <AdminDatePicker
                  id="booking-travel-date"
                  ariaLabel="Travel date"
                  value={travelDate}
                  onChange={setTravelDate}
                  placeholder="Select travel date"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-travelers"
                  className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                >
                  Travelers (Pax) *
                </label>
                <input
                  id="booking-travelers"
                  type="number"
                  min={1}
                  max={200}
                  value={travelersCount}
                  onChange={(e) => setTravelersCount(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-total-amount"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
              >
                Total Booking Amount (INR ₹) *
              </label>
              <input
                id="booking-total-amount"
                type="number"
                min={1}
                step="0.01"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="e.g., 48000"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
              >
                Notes (Optional)
              </label>
              <textarea
                id="booking-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Room preference, pickup details, etc."
                className={INPUT_CLASS}
              />
            </div>

            {lead.status !== "CONVERTED" && (
              <label className="flex items-center gap-2 text-xs text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={markLeadConverted}
                  onChange={(e) => setMarkLeadConverted(e.target.checked)}
                />
                <span>
                  Also mark this lead as <strong>CONVERTED</strong>
                </span>
              </label>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--admin-border)] pt-4">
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
                <TicketCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {busy ? "Creating..." : "Confirm Booking"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
