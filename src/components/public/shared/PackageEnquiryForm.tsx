"use client";

import { useRef, useState, type FormEvent } from "react";

interface PackageEnquiryFormProps {
  defaultDestination?: string;
  submitLabel?: string;
}

export function PackageEnquiryForm({
  defaultDestination = "",
  submitLabel = "Submit Enquiry",
}: PackageEnquiryFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [destination, setDestination] = useState(defaultDestination);
  const [travelDates, setTravelDates] = useState("");
  const [travellers, setTravellers] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState("");
  const [submittedDestination, setSubmittedDestination] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const busyRef = useRef(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);

    const parsedGroup = travellers.trim().match(/\d+/);
    const numTravelers = parsedGroup ? Number(parsedGroup[0]) : null;

    busyRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          destination: destination.trim(),
          travelDates: travelDates.trim(),
          numTravelers,
          additionalDetails: details.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const firstFieldErr = data.fieldErrors
          ? Object.values(data.fieldErrors as Record<string, string>)[0]
          : null;
        setError(firstFieldErr || data.error || "Unable to submit enquiry. Please check your details.");
        return;
      }

      // Trigger GA4 form_submission event if configured
      if (typeof window !== "undefined") {
        const w = window as unknown as { gtag?: (...args: unknown[]) => void };
        w.gtag?.("event", "form_submission", {
          destination: destination.trim() || "General",
        });
      }

      setSubmittedName(name.trim());
      setSubmittedDestination(destination.trim());
      setSubmitted(true);
      setName("");
      setPhone("");
      setEmail("");
      setDestination(defaultDestination);
      setTravelDates("");
      setTravellers("");
      setDetails("");
    } catch {
      setError("Network error while submitting enquiry. Please try again.");
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div role="status" className="border border-black p-6 text-sm">
        <p className="font-bold">Thank you — your travel enquiry has been received!</p>
        <p className="mt-2">
          Thank you, {submittedName}. Our team has logged your enquiry for{" "}
          <strong>{submittedDestination || "your trip"}</strong> and will connect with you shortly.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-4 border border-black px-4 py-2 text-xs font-medium"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 border border-black p-6">
      {error && (
        <div role="alert" className="border border-black p-3 text-xs font-bold">
          Error: {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="enq-name" className="mb-1 block text-xs font-bold uppercase">
            Name *
          </label>
          <input
            id="enq-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label htmlFor="enq-phone" className="mb-1 block text-xs font-bold uppercase">
            Phone / WhatsApp Number *
          </label>
          <input
            id="enq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 XXXXX XXXXX"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label htmlFor="enq-email" className="mb-1 block text-xs font-bold uppercase">
            Email *
          </label>
          <input
            id="enq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label htmlFor="enq-destination" className="mb-1 block text-xs font-bold uppercase">
            Interested Trip or Destination *
          </label>
          <input
            id="enq-destination"
            type="text"
            required
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="e.g., Meghalaya Group Journey"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label htmlFor="enq-dates" className="mb-1 block text-xs font-bold uppercase">
            Preferred Travel Dates
          </label>
          <input
            id="enq-dates"
            type="text"
            value={travelDates}
            onChange={(e) => setTravelDates(e.target.value)}
            placeholder="e.g., Next month / Flexible"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label htmlFor="enq-travellers" className="mb-1 block text-xs font-bold uppercase">
            Number of Travellers
          </label>
          <input
            id="enq-travellers"
            type="text"
            value={travellers}
            onChange={(e) => setTravellers(e.target.value)}
            placeholder="e.g., 1 (Solo), 4 (Family), 25 (Group)"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </div>

      <div>
        <label htmlFor="enq-details" className="mb-1 block text-xs font-bold uppercase">
          Additional Requirements
        </label>
        <textarea
          id="enq-details"
          rows={4}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Share any questions, preferences, or customisation needs..."
          className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="border border-black bg-white px-6 py-3 text-sm font-bold disabled:opacity-40"
      >
        {submitting ? "Submitting..." : submitLabel}
      </button>
    </form>
  );
}
