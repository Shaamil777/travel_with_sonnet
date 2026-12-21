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

interface ManualLeadFormProps {
  staffUsers: CrmUserRecord[];
  isAdmin?: boolean;
}

export function ManualLeadForm({ staffUsers, isAdmin = true }: ManualLeadFormProps) {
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
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {errorEntries.length > 0 && (
        <div
          data-testid="validation-errors"
          aria-label="Validation errors"
          className="border border-black p-4 text-xs"
        >
          <p className="font-bold uppercase">Validation Errors ({errorEntries.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errorEntries.map(([field, msg]) => (
              <li key={field}>
                <strong>{field}:</strong> {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 01 / Customer Contact Details */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          1. Customer Information
        </legend>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="lead-name" className="mb-1 block text-xs font-bold uppercase">
              Customer Name *
            </label>
            <input
              id="lead-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Arjun Menon"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.name && <p className="mt-1 text-xs font-bold">Error: {errors.name}</p>}
          </div>
          <div>
            <label htmlFor="lead-phone" className="mb-1 block text-xs font-bold uppercase">
              Phone Number *
            </label>
            <input
              id="lead-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 00000"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.phone && <p className="mt-1 text-xs font-bold">Error: {errors.phone}</p>}
          </div>
          <div>
            <label htmlFor="lead-email" className="mb-1 block text-xs font-bold uppercase">
              Email Address *
            </label>
            <input
              id="lead-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@example.com"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.email && <p className="mt-1 text-xs font-bold">Error: {errors.email}</p>}
          </div>
        </div>
      </fieldset>

      {/* 02 / Travel & Enquiry Details */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          2. Travel &amp; Enquiry Details
        </legend>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="lead-destination" className="mb-1 block text-xs font-bold uppercase">
              Target Destination
            </label>
            <input
              id="lead-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Meghalaya & Kaziranga"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="lead-dates" className="mb-1 block text-xs font-bold uppercase">
              Travel Dates / Requirements
            </label>
            <input
              id="lead-dates"
              type="text"
              value={travelDates}
              onChange={(e) => setTravelDates(e.target.value)}
              placeholder="e.g., Feb 10 – Feb 16, 2027"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="lead-travelers" className="mb-1 block text-xs font-bold uppercase">
              Group Size
            </label>
            <input
              id="lead-travelers"
              type="number"
              min={1}
              value={numTravelers}
              onChange={(e) => setNumTravelers(e.target.value)}
              placeholder="e.g., 4"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
        <div>
          <label htmlFor="lead-details" className="mb-1 block text-xs font-bold uppercase">
            Enquiry Details / Notes
          </label>
          <textarea
            id="lead-details"
            rows={4}
            value={additionalDetails}
            onChange={(e) => setAdditionalDetails(e.target.value)}
            placeholder="Record phone or walk-in enquiry notes, budget expectations, or special requests..."
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>

      {/* 03 / CRM Routing & Follow-up */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          3. CRM Classification &amp; Follow-up
        </legend>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="lead-source" className="mb-1 block text-xs font-bold uppercase">
              Source Channel *
            </label>
            <select
              id="lead-source"
              value={source}
              onChange={(e) => setSource(e.target.value as LeadSourceValue)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            >
              {manualSources.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lead-stage" className="mb-1 block text-xs font-bold uppercase">
              Initial Stage
            </label>
            <select
              id="lead-stage"
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStageValue)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            >
              {LEAD_STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          {isAdmin && (
            <div>
              <label htmlFor="lead-assignee" className="mb-1 block text-xs font-bold uppercase">
                Assign to Staff
              </label>
              <select
                id="lead-assignee"
                value={assignedToUserId}
                onChange={(e) => setAssignedToUserId(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              >
                <option value="">Unassigned</option>
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="lead-followup" className="mb-1 block text-xs font-bold uppercase">
              Next Follow-up Date
            </label>
            <input
              id="lead-followup"
              type="date"
              value={nextFollowupDate}
              onChange={(e) => setNextFollowupDate(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={enrollInDrip}
            onChange={(e) => setEnrollInDrip(e.target.checked)}
          />
          <span>Enroll this manual lead in the active primary WhatsApp drip sequence</span>
        </label>
      </fieldset>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-3 border border-black p-4 text-sm">
        <Link href="/crm/leads" className="border border-black px-4 py-2">
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="border border-black px-5 py-2 font-bold disabled:opacity-40"
        >
          {saving ? "Creating..." : "Create Lead"}
        </button>
      </div>
    </form>
  );
}
