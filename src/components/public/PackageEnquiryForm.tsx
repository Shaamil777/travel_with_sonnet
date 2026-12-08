"use client";

import { useState, type FormEvent } from "react";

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
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="border border-black p-6 text-sm">
        <p className="font-bold">Enquiry received (wireframe preview)</p>
        <p className="mt-2">
          Thank you, {name}. Your enquiry for <strong>{destination || "your trip"}</strong> will be
          connected to the CRM lead API (<code>/api/leads</code>) in the backend phase.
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
    <form onSubmit={handleSubmit} className="space-y-4 border border-black p-6">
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

      <button type="submit" className="border border-black bg-white px-6 py-3 text-sm font-bold">
        {submitLabel}
      </button>
    </form>
  );
}
