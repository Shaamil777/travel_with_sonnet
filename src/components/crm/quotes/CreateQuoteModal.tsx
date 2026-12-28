"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { ZodError } from "zod";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { Button } from "@/components/ui/button";
import type { StoredPackage } from "@/lib/cmsStore";
import { createQuoteSchema, formatCrmZodErrors } from "@/lib/crmValidation";
import { calculateQuoteTotal, type QuotePricing } from "@/lib/quotes";

type Package = Pick<StoredPackage, "slug" | "title" | "destination" | "startingPrice" | "inclusions">;
type Errors = Record<string, string>;
type Props = { leadId: string; onClose: () => void; onCreated: () => void };

const initial = {
  packageSlug: "", title: "", destination: "", travelDate: "", validUntil: "",
  travelersCount: "1", pricePerPerson: "", discount: "0",
  inclusions: "", exclusions: "", notes: "",
};
const inputClass = "w-full min-w-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-base focus:border-[var(--admin-primary)] focus:outline-none sm:text-sm";
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});

function preview({ pricePerPerson, travelersCount, discount }: QuotePricing): {
  total: number | null; errors: Errors;
} {
  try {
    return { total: calculateQuoteTotal(pricePerPerson, travelersCount, discount), errors: {} };
  } catch (error) {
    if (!(error instanceof ZodError)) throw error;
    const errors = formatCrmZodErrors(error);
    for (const issue of error.issues) {
      if (issue.code === "custom" || issue.code === "too_big") continue;
      const field = String(issue.path[0]);
      errors[field] = field === "travelersCount"
        ? "Enter a whole number of at least 1."
        : "Enter a whole rupee amount of 0 or more.";
    }
    return { total: null, errors };
  }
}

function Field({ name, label, error, children }: {
  name: keyof typeof initial; label: string; error?: string; children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={`quote-${name}`} className="mb-1 block text-xs font-semibold text-[var(--admin-text-muted)]">
        {label}
      </label>
      {children}
      {error && <p role="alert" className="mt-1 text-xs text-[var(--admin-danger)]">{error}</p>}
    </div>
  );
}

export function CreateQuoteModal({ leadId, onClose, onCreated }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState(initial);
  const [packages, setPackages] = useState<Package[] | null>(null);
  const [packageError, setPackageError] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const controller = new AbortController();
    async function loadPackages() {
      try {
        const response = await fetch("/api/packages", { signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.packages)) throw new Error();
        if (!controller.signal.aborted) setPackages(data.packages);
      } catch {
        if (!controller.signal.aborted) setPackageError(true);
      }
    }
    void loadPackages();
    return () => {
      controller.abort();
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function change(values: Partial<typeof initial>) {
    setForm((previous) => ({ ...previous, ...values }));
    setErrors((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(values)) delete next[key];
      // A change to any pricing input can resolve a subtotal or discount error.
      if ("pricePerPerson" in values || "travelersCount" in values || "discount" in values) {
        delete next.pricePerPerson;
        delete next.travelersCount;
        delete next.discount;
      }
      delete next._form;
      return next;
    });
  }

  function selectPackage(slug: string) {
    const item = packages?.find((entry) => entry.slug === slug);
    if (!item) return change({ packageSlug: "" });
    change({
      packageSlug: item.slug,
      title: item.title,
      destination: item.destination,
      pricePerPerson: item.startingPrice?.toString() ?? "",
      inclusions: item.inclusions.join("\n"),
    });
  }

  const payload = {
    ...form, leadId, packageSlug: form.packageSlug || null,
    travelersCount: form.travelersCount ? Number(form.travelersCount) : NaN,
    pricePerPerson: form.pricePerPerson ? Number(form.pricePerPerson) : NaN,
    discount: Number(form.discount || 0),
  };
  const pricing = preview(payload);

  function showErrors(messages: Errors) {
    setErrors(messages);
    const first = Object.keys(initial).find((key) => messages[key]);
    if (first) requestAnimationFrame(() => dialog.current?.querySelector<HTMLElement>(`#quote-${first}`)?.focus());
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const checked = createQuoteSchema.safeParse(payload);
    if (!checked.success) {
      const messages = formatCrmZodErrors(checked.error);
      if (!form.validUntil) messages.validUntil = "Choose a validity date.";
      showErrors({ ...messages, ...pricing.errors });
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      // The API expects date strings and calculates its own total.
      const response = await fetch("/api/quotes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.quote?.id) {
        setSaving(false);
        showErrors({ _form: data?.error || "Could not save this quote.", ...data?.fieldErrors });
        return;
      }
      onCreated();
    } catch {
      setSaving(false);
      setErrors({ _form: "Could not confirm the save. Check your connection and the quotes list." });
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="create-quote-heading"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.querySelector('[aria-expanded="true"]')) {
          event.preventDefault();
        }
      }}
      className="m-auto w-[calc(100%-1rem)] max-w-2xl rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-bg)] text-[var(--admin-text)] shadow-xl backdrop:bg-[#1f1829]/40">
      <form onSubmit={save} noValidate className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2">
          <h2 id="create-quote-heading" className="font-bold text-[var(--admin-primary)]">Create Quote</h2>
          <Button type="button" variant="ghost" size="icon" aria-label="Close quote form" disabled={saving} onClick={onClose}>
            <X aria-hidden />
          </Button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4">
          <fieldset disabled={saving} className="min-w-0 space-y-4">
            <Field name="packageSlug" label="Package (optional)" error={errors.packageSlug}>
              <AdminSelect id="quote-packageSlug" value={form.packageSlug} onChange={selectPackage}
                className="[&>button]:min-h-10" disabled={!packages?.length}
                options={[
                  { value: "", label: !packages && !packageError ? "Loading packages…" : "Custom quote" },
                  ...(packages ?? []).map((item) => ({ value: item.slug, label: item.title })),
                ]} />
              {packageError && <p role="status" className="mt-1 text-xs">Packages unavailable. Enter details manually.</p>}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["title", "destination"] as const).map((name) => (
                <Field key={name} name={name} label={name === "title" ? "Trip title" : "Destination"} error={errors[name]}>
                  <input id={`quote-${name}`} className={inputClass} required value={form[name]}
                    onChange={(e) => change({ [name]: e.target.value })} />
                </Field>
              ))}
              {(["travelDate", "validUntil"] as const).map((name) => (
                <Field key={name} name={name} label={name === "travelDate" ? "Travel date (optional)" : "Valid until"} error={errors[name]}>
                  <AdminDatePicker id={`quote-${name}`} value={form[name]}
                    className="[&>button]:min-h-10 [&>[role=dialog]]:static [&>[role=dialog]]:mt-1 [&>[role=dialog]]:max-w-full"
                    onChange={(day) => change({ [name]: day })} />
                </Field>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {(["travelersCount", "pricePerPerson", "discount"] as const).map((name) => (
                <Field key={name} name={name}
                  label={{ travelersCount: "Travellers", pricePerPerson: "Price per person (₹)", discount: "Discount (₹)" }[name]}
                  error={errors[name] || (form[name] && pricing.errors[name])}>
                  <input id={`quote-${name}`} type="number" inputMode="numeric" step="1"
                    min={name === "travelersCount" ? 1 : 0} required={name !== "discount"}
                    placeholder={{ discount: "0", travelersCount: "1", pricePerPerson: "Enter amount" }[name]} className={inputClass}
                    value={form[name]} onChange={(e) => change({ [name]: e.target.value })} />
                  {name === "pricePerPerson" && form.packageSlug && !form.pricePerPerson && !errors[name] &&
                    <p className="mt-1 text-xs text-[var(--admin-text-muted)]">Enter the agreed price.</p>}
                </Field>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["inclusions", "exclusions", "notes"] as const).map((name) => (
                <div key={name} className={name === "notes" ? "sm:col-span-2" : ""}>
                  <Field name={name} label={{ inclusions: "Inclusions", exclusions: "Exclusions", notes: "Notes (optional)" }[name]} error={errors[name]}>
                    <textarea id={`quote-${name}`} rows={name === "notes" ? 2 : 4}
                      placeholder={name === "notes" ? "Visible to the customer" : "One item per line"}
                      className={inputClass} value={form[name]} onChange={(e) => change({ [name]: e.target.value })} />
                  </Field>
                </div>
              ))}
            </div>
          </fieldset>
        </div>
        <footer className="shrink-0 space-y-2 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3">
          {errors._form && <p role="alert" className="text-xs text-[var(--admin-danger)]">{errors._form}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div aria-live="polite" className="min-w-0 text-xs text-[var(--admin-text-muted)]">
              {pricing.total !== null && (
                <p>{rupees.format(payload.pricePerPerson)} × {payload.travelersCount} − {rupees.format(payload.discount)}</p>
              )}
              <strong className="text-base text-[var(--admin-primary)]">Total {pricing.total === null ? "—" : rupees.format(pricing.total)}</strong>
            </div>
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save Quote"}</Button>
            </div>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
