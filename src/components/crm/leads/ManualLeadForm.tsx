"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LEAD_SOURCES,
  LEAD_STAGES,
  type LeadSourceValue,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";
import { PackageDestinationPicker } from "@/components/shared/PackageDestinationPicker";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";

interface ManualLeadFormProps {
  staffUsers: CrmUserRecord[];
  isAdmin?: boolean;
  onCancel?: () => void;
  onSuccess?: (leadId: string) => void;
}

const inputCls =
  "w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-xs text-[var(--admin-text)] focus:border-[var(--admin-primary)] focus:outline-none";

const labelCls =
  "mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]";

export function ManualLeadForm({
  staffUsers,
  isAdmin = true,
  onCancel,
  onSuccess,
}: ManualLeadFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [destination, setDestination] = useState("");
  const [travelDates, setTravelDates] = useState("");
  const [numTravelers, setNumTravelers] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [source, setSource] = useState<LeadSourceValue>("PHONE_CALL");
  const [status, setStatus] = useState<LeadStageValue>("NEW");
  const [assignedToUserId, setAssignedToUserId] = useState("");
  const [nextFollowupDate, setNextFollowupDate] = useState("");
  const [enrollInDrip, setEnrollInDrip] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const busyRef = useRef(false);
  const lastSubmitRef = useRef(0);

  const manualSources = LEAD_SOURCES.filter((s) => s.manualAllowed);

  const resetForm = () => {
    setName("");
    setPhone("");
    setEmail("");
    setDestination("");
    setTravelDates("");
    setNumTravelers("");
    setAdditionalDetails("");
    setSource("PHONE_CALL");
    setStatus("NEW");
    setAssignedToUserId("");
    setNextFollowupDate("");
    setEnrollInDrip(false);
    setErrors({});
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (busyRef.current || now - lastSubmitRef.current < 500) return;

    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Customer name is required (min 2 chars).";
    if (phone.trim().length < 7) nextErrors.phone = "Valid phone number is required.";
    if (!email.trim().includes("@")) nextErrors.email = "Valid email address is required.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setNotice("Please fix the validation errors below.");
      return;
    }

    busyRef.current = true;
    lastSubmitRef.current = now;
    setSaving(true);
    setErrors({});
    setNotice(null);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          destination: destination.trim(),
          travelDates: travelDates.trim(),
          numTravelers: numTravelers ? Number(numTravelers) : null,
          additionalDetails: additionalDetails.trim(),
          source,
          status,
          assignedToUserId: isAdmin ? assignedToUserId || null : null,
          nextFollowupDate: nextFollowupDate || null,
          enrollInDrip,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setNotice(data.error ?? "Failed to create lead.");
        return;
      }

      resetForm();
      onSuccess?.(data.lead.id);
      router.refresh();
      router.push(`/crm/leads/${data.lead.id}`);
    } catch {
      setNotice("Network error while creating lead.");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  const errorEntries = Object.entries(errors);

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-4">
      {notice && (
        <div
          role="status"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-accent-soft)] px-3 py-2 text-xs text-[var(--admin-accent-text)]"
        >
          <strong>Status:</strong> {notice}
        </div>
      )}

      {errorEntries.length > 0 && (
        <div
          data-testid="validation-errors"
          aria-label="Validation errors"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)] bg-[var(--admin-danger-bg)] p-3 text-xs text-[var(--admin-danger)]"
        >
          <p className="font-bold uppercase">Validation Errors ({errorEntries.length})</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {errorEntries.map(([field, msg]) => (
              <li key={field}>
                <strong>{field}:</strong> {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. Customer Information */}
      <fieldset className="space-y-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <legend className="px-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-primary)]">
          1. Customer Information
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="lead-name" className={labelCls}>
              Customer Name *
            </label>
            <input
              id="lead-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Arjun Menon"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="lead-phone" className={labelCls}>
              Phone Number *
            </label>
            <input
              id="lead-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 11223"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="lead-email" className={labelCls}>
              Email Address *
            </label>
            <input
              id="lead-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="arjun@example.com"
              className={inputCls}
            />
          </div>
        </div>
      </fieldset>

      {/* 2. Travel Details */}
      <fieldset className="space-y-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <legend className="px-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-primary)]">
          2. Travel Requirements
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <PackageDestinationPicker
            id="lead-destination"
            label="Target Destination"
            value={destination}
            onChange={setDestination}
          />
          <div>
            <label htmlFor="lead-dates" className={labelCls}>
              Travel Dates
            </label>
            <input
              id="lead-dates"
              type="text"
              value={travelDates}
              onChange={(e) => setTravelDates(e.target.value)}
              placeholder="e.g., Jan 2027"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="lead-group" className={labelCls}>
              Travelers
            </label>
            <input
              id="lead-group"
              type="number"
              min={1}
              value={numTravelers}
              onChange={(e) => setNumTravelers(e.target.value)}
              placeholder="2"
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label htmlFor="lead-details" className={labelCls}>
            Enquiry Details / Notes
          </label>
          <textarea
            id="lead-details"
            rows={2}
            value={additionalDetails}
            onChange={(e) => setAdditionalDetails(e.target.value)}
            placeholder="Preferred pace, accommodation notes, special requests..."
            className={inputCls}
          />
        </div>
      </fieldset>

      {/* 3. CRM Routing & Follow-up */}
      <fieldset className="space-y-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <legend className="px-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-primary)]">
          3. Routing &amp; Follow-up
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-source" className={labelCls}>
              Source Channel
            </label>
            <AdminSelect
              id="lead-source"
              value={source}
              onChange={(v) => setSource(v as LeadSourceValue)}
              options={manualSources.map((s) => ({ value: s.value, label: s.label }))}
            />
          </div>
          <div>
            <label htmlFor="lead-stage" className={labelCls}>
              Initial Stage
            </label>
            <AdminSelect
              id="lead-stage"
              value={status}
              onChange={(v) => setStatus(v as LeadStageValue)}
              options={LEAD_STAGES.map((st) => ({ value: st.value, label: st.label }))}
            />
          </div>
          {isAdmin && (
            <div>
              <label htmlFor="lead-staff" className={labelCls}>
                Assign To Staff
              </label>
              <AdminSelect
                id="lead-staff"
                value={assignedToUserId}
                onChange={setAssignedToUserId}
                options={[
                  { value: "", label: "Unassigned" },
                  ...staffUsers.map((u) => ({ value: u.id, label: u.name })),
                ]}
              />
            </div>
          )}
          <div>
            <label htmlFor="lead-followup" className={labelCls}>
              Next Follow-up Date
            </label>
            <AdminDatePicker
              id="lead-followup"
              value={nextFollowupDate}
              onChange={setNextFollowupDate}
              placeholder="Select date"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--admin-text)]">
          <input
            type="checkbox"
            checked={enrollInDrip}
            onChange={(e) => setEnrollInDrip(e.target.checked)}
          />
          <span>Enroll in active primary WhatsApp drip sequence</span>
        </label>
      </fieldset>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 text-xs">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3.5 py-2 font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-accent-soft)]"
          >
            Cancel
          </button>
        ) : (
          <Link
            href="/crm/leads"
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3.5 py-2 font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-accent-soft)]"
          >
            Cancel
          </Link>
        )}
        <button
          type="submit"
          disabled={saving}
          className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 font-semibold text-white transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
        >
          {saving ? "Creating..." : "Create Lead"}
        </button>
      </div>
    </form>
  );
}
