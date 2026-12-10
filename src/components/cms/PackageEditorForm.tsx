"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StoredPackage } from "@/lib/cmsStore";
import type { ItineraryDay } from "@/data/package-details";
import { HOME_PAGE_DATA } from "@/data/home";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";
import { SITE_DATA } from "@/data/site";
import { formatZodErrors, packageInputSchema, slugify } from "@/lib/cmsValidation";
import { SeoFieldsSection, type SeoFormValues } from "@/components/cms/SeoFieldsSection";

type PackageEditorTab = "details" | "extras" | "seo" | "preview";

interface PackageEditorFormProps {
  initial?: StoredPackage | null;
}

export function PackageEditorForm({ initial }: PackageEditorFormProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PackageEditorTab>("details");

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [categorySlug, setCategorySlug] = useState(initial?.categorySlug ?? "group-trips");
  const [destination, setDestination] = useState(initial?.destination ?? "");
  const [region, setRegion] = useState<StoredPackage["region"]>(
    initial?.region ?? "Northeast India",
  );
  const [duration, setDuration] = useState(initial?.duration ?? "5 Days / 4 Nights");
  const [upcomingDeparture, setUpcomingDeparture] = useState(initial?.upcomingDeparture ?? "");
  const [startingPrice, setStartingPrice] = useState(
    initial?.startingPrice != null ? String(initial.startingPrice) : "",
  );
  const [publishDate, setPublishDate] = useState(initial?.publishDate ?? "");
  const [isStrangersCamp, setIsStrangersCamp] = useState(Boolean(initial?.isStrangersCamp));
  const [isFeatured, setIsFeatured] = useState(Boolean(initial?.isFeatured));
  const [status, setStatus] = useState<string>(initial?.status ?? "Draft");
  const [shortDescription, setShortDescription] = useState(initial?.summary ?? "");
  const [fullDescription, setFullDescription] = useState(initial?.overview.join("\n\n") ?? "");
  const [itinerary, setItinerary] = useState<ItineraryDay[]>(
    initial?.itinerary ?? [
      { day: 1, title: "Arrival & Group Orientation", description: "Meet Sonnet and check in." },
    ],
  );
  const [inclusions, setInclusions] = useState((initial?.inclusions ?? []).join("\n"));
  const [exclusions, setExclusions] = useState((initial?.exclusions ?? []).join("\n"));
  const [importantInfo, setImportantInfo] = useState((initial?.importantInfo ?? []).join("\n"));
  const [faqs, setFaqs] = useState<{ question: string; answer: string }[]>(initial?.faqs ?? []);
  const [featuredImage, setFeaturedImage] = useState(initial?.featuredImage ?? "");
  const [featuredImageAlt, setFeaturedImageAlt] = useState(initial?.featuredImageAlt ?? "");
  const [galleryImages, setGalleryImages] = useState(initial?.gallery ?? []);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [seo, setSeo] = useState<SeoFormValues>(
    initial?.seo ?? {
      metaTitle: "",
      metaDescription: "",
      metaKeywords: "",
      canonicalUrl: "",
      ogTitle: "",
      ogDescription: "",
      ogImage: "",
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const lastSubmitAtRef = useRef(0);
  const [notice, setNotice] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!initial) {
      const nextSlug = slugify(val);
      setSlug(nextSlug);
      setSeo((prev) => ({
        ...prev,
        metaTitle: prev.metaTitle || (val ? `${val} | ${SITE_DATA.brandName}` : ""),
        canonicalUrl: nextSlug ? `https://${SITE_DATA.domain}/packages/${nextSlug}` : "",
      }));
    }
  };

  const addDay = () => {
    setItinerary((prev) => [...prev, { day: prev.length + 1, title: "", description: "" }]);
  };

  const removeDay = (dayNum: number) => {
    setItinerary((prev) =>
      prev.filter((d) => d.day !== dayNum).map((d, idx) => ({ ...d, day: idx + 1 })),
    );
  };

  const moveDay = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= itinerary.length) return;
    setItinerary((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((d, idx) => ({ ...d, day: idx + 1 }));
    });
  };

  const updateDay = (dayNum: number, field: "title" | "description", value: string) => {
    setItinerary((prev) => prev.map((d) => (d.day === dayNum ? { ...d, [field]: value } : d)));
  };

  const uploadMediaFile = async (file: File, alt: string): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", alt);
    formData.append("usedIn", `Package: ${title || slug || "New Package"}`);

    setUploadingImage(true);
    setNotice(null);
    try {
      const res = await fetch("/api/media", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setErrors((prev) => ({ ...prev, ...(data.fieldErrors ?? {}) }));
        setNotice(data.error ?? "Image upload failed.");
        return null;
      }
      setNotice(`Uploaded image: ${data.item.filename}`);
      return data.item.url as string;
    } catch {
      setNotice("Network error while uploading image.");
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const alt = featuredImageAlt.trim() || `${destination || title || "Travel package"} cover photo`;
    const url = await uploadMediaFile(file, alt);
    if (url) {
      setFeaturedImage(url);
      if (!featuredImageAlt.trim()) setFeaturedImageAlt(alt);
    }
  };

  const handleGalleryUpload = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const caption = galleryImages[idx]?.caption?.trim() || `${destination || "Trip"} gallery photo`;
    const url = await uploadMediaFile(file, caption);
    if (url) {
      setGalleryImages((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, url } : item)),
      );
    }
  };

  const resetFormFields = () => {
    setActiveTab("details");
    setTitle(initial?.title ?? "");
    setSlug(initial?.slug ?? "");
    setCategorySlug(initial?.categorySlug ?? "group-trips");
    setDestination(initial?.destination ?? "");
    setRegion(initial?.region ?? "Northeast India");
    setDuration(initial?.duration ?? "5 Days / 4 Nights");
    setUpcomingDeparture(initial?.upcomingDeparture ?? "");
    setStartingPrice(initial?.startingPrice != null ? String(initial.startingPrice) : "");
    setPublishDate(initial?.publishDate ?? "");
    setIsStrangersCamp(Boolean(initial?.isStrangersCamp));
    setIsFeatured(Boolean(initial?.isFeatured));
    setStatus(initial?.status ?? "Draft");
    setShortDescription(initial?.summary ?? "");
    setFullDescription(initial?.overview.join("\n\n") ?? "");
    setItinerary(
      initial?.itinerary ?? [
        { day: 1, title: "Arrival & Group Orientation", description: "Meet Sonnet and check in." },
      ],
    );
    setInclusions((initial?.inclusions ?? []).join("\n"));
    setExclusions((initial?.exclusions ?? []).join("\n"));
    setImportantInfo((initial?.importantInfo ?? []).join("\n"));
    setFaqs(initial?.faqs ?? []);
    setFeaturedImage(initial?.featuredImage ?? "");
    setFeaturedImageAlt(initial?.featuredImageAlt ?? "");
    setGalleryImages(initial?.gallery ?? []);
    setSeo(
      initial?.seo ?? {
        metaTitle: "",
        metaDescription: "",
        metaKeywords: "",
        canonicalUrl: "",
        ogTitle: "",
        ogDescription: "",
        ogImage: "",
      },
    );
    setErrors({});
  };

  const handleDiscard = () => {
    if (!window.confirm("Discard unsaved changes?")) return;
    resetFormFields();
    setNotice("Unsaved changes discarded.");
  };

  const handleDuplicate = async () => {
    if (!initial || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", slugs: [initial.slug] }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Failed to duplicate package.");
        return;
      }
      const created = data.packages[0] as StoredPackage;
      router.refresh();
      router.push(`/cms/packages/${created.slug}/edit`);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initial || savingRef.current) return;
    if (!window.confirm(`Delete "${initial.title}" permanently?`)) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await fetch(`/api/packages/${initial.slug}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
        router.push("/cms/packages");
      } else {
        setNotice("Failed to delete package.");
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const savePackage = async (nextStatus: string) => {
    const now = Date.now();
    if (savingRef.current || now - lastSubmitAtRef.current < 500) return;
    setErrors({});
    setNotice(null);

    const parsedPrice = startingPrice.trim() === "" ? null : Number(startingPrice.trim());
    if (parsedPrice !== null && Number.isNaN(parsedPrice)) {
      setErrors({ startingPrice: "Enter a valid number or leave blank." });
      setNotice("Please fix the validation errors below.");
      return;
    }

    const payload = {
      title,
      slug,
      categorySlug,
      destination,
      region,
      duration,
      upcomingDeparture,
      startingPrice: parsedPrice,
      publishDate,
      isStrangersCamp,
      isFeatured,
      status: nextStatus,
      summary: shortDescription,
      overview: fullDescription
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
      itinerary,
      inclusions: inclusions
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
      exclusions: exclusions
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
      importantInfo: importantInfo
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
      faqs,
      featuredImage,
      featuredImageAlt,
      galleryImages,
      seo,
    };

    const parsed = packageInputSchema.safeParse(payload);
    if (!parsed.success) {
      const formatted = formatZodErrors(parsed.error);
      setErrors(formatted);
      setNotice(
        `Validation failed (${Object.keys(formatted).length} issue${Object.keys(formatted).length > 1 ? "s" : ""}). Fix highlighted fields before saving.`,
      );
      return;
    }

    lastSubmitAtRef.current = now;
    savingRef.current = true;
    setSaving(true);
    try {
      const endpoint = initial ? `/api/packages/${initial.slug}` : "/api/packages";
      const method = initial ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setNotice(data.error ?? "Failed to save package.");
        return;
      }
      setStatus(nextStatus);
      setNotice(`Saved package "${data.package.title}" (${data.package.status}).`);
      if (!initial) {
        resetFormFields();
      }
      router.refresh();
      if (!initial || data.package.slug !== initial.slug) {
        router.push(`/cms/packages/${data.package.slug}/edit`);
      }
    } catch {
      setNotice("Network error while saving package.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void savePackage(status === "Draft" ? "Published" : status);
  };

  const errorEntries = Object.entries(errors);
  const previewPrice =
    startingPrice.trim() && !Number.isNaN(Number(startingPrice)) && Number(startingPrice) > 0
      ? `₹${Number(startingPrice).toLocaleString("en-IN")}`
      : "Enquire for pricing";

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-4 text-sm">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {errorEntries.length > 0 && (
        <div
          role="alert"
          data-testid="validation-errors"
          aria-label="Validation errors"
          className="border border-black p-4 text-xs"
        >
          <p className="font-bold uppercase">Validation Errors ({errorEntries.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errorEntries.slice(0, 8).map(([key, msg]) => (
              <li key={key}>
                <code>{key}</code>: {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-black pb-3 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`border border-black px-4 py-2 ${activeTab === "details" ? "font-bold underline" : ""}`}
        >
          1. Details &amp; Itinerary
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("extras")}
          className={`border border-black px-4 py-2 ${activeTab === "extras" ? "font-bold underline" : ""}`}
        >
          2. Inclusions, FAQs &amp; Media
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("seo")}
          className={`border border-black px-4 py-2 ${activeTab === "seo" ? "font-bold underline" : ""}`}
        >
          3. SEO &amp; Open Graph
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          className={`border border-black px-4 py-2 ${activeTab === "preview" ? "font-bold underline" : ""}`}
        >
          4. Preview Before Publishing
        </button>
      </div>

      {/* TAB 1: Basic Info, Descriptions & Itinerary */}
      {activeTab === "details" && (
        <div className="space-y-6">
          <fieldset className="space-y-4 border border-black p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider">
              1. Basic Information
            </legend>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Package Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g., Meghalaya Hills & Living Root Bridges"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.title && <p className="mt-1 text-xs font-bold">Error: {errors.title}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">URL Slug *</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="meghalaya-group-journey"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.slug && <p className="mt-1 text-xs font-bold">Error: {errors.slug}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Category</label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                >
                  {HOME_PAGE_DATA.travelExperiences.items.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Destination *</label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g., Meghalaya"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.destination && (
                  <p className="mt-1 text-xs font-bold">Error: {errors.destination}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Region</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as StoredPackage["region"])}
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                >
                  <option value="Northeast India">Northeast India</option>
                  <option value="Kerala">Kerala</option>
                  <option value="Other Indian Destinations">Other Indian Destinations</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Duration *</label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g., 6 Days / 5 Nights"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.duration && (
                  <p className="mt-1 text-xs font-bold">Error: {errors.duration}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">
                  Starting Price (INR — leave blank for &quot;Enquire for pricing&quot;)
                </label>
                <input
                  type="number"
                  min="0"
                  value={startingPrice}
                  onChange={(e) => setStartingPrice(e.target.value)}
                  placeholder="Leave blank → Enquire for pricing"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.startingPrice && (
                  <p className="mt-1 text-xs font-bold">Error: {errors.startingPrice}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">
                  Upcoming Departure (optional)
                </label>
                <input
                  type="text"
                  value={upcomingDeparture}
                  onChange={(e) => setUpcomingDeparture(e.target.value)}
                  placeholder="e.g., Upcoming batch — Dates on enquiry"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">
                  Publish Date (optional)
                </label>
                <input
                  type="date"
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isStrangersCamp}
                  onChange={(e) => setIsStrangersCamp(e.target.checked)}
                />
                <span>Strangers Camp Eligible</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>Show in Homepage Featured Journeys</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="space-y-4 border border-black p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider">
              2. Descriptions
            </legend>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase">
                Short Description * ({shortDescription.length}/400)
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
              {errors.summary && <p className="mt-1 text-xs font-bold">Error: {errors.summary}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase">
                Full Overview Description * (paragraphs separated by blank lines)
              </label>
              <textarea
                rows={4}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
              {errors.overview && (
                <p className="mt-1 text-xs font-bold">Error: {errors.overview}</p>
              )}
            </div>
          </fieldset>

          <fieldset className="space-y-4 border border-black p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider">
              3. Day-wise Itinerary Builder *
            </legend>
            {errors.itinerary && <p className="text-xs font-bold">Error: {errors.itinerary}</p>}

            <div className="space-y-4">
              {itinerary.map((item, idx) => (
                <div key={item.day} className="space-y-3 border border-black p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase">Day {item.day}</span>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveDay(idx, -1)}
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Move Up
                      </button>
                      <button
                        type="button"
                        disabled={idx === itinerary.length - 1}
                        onClick={() => moveDay(idx, 1)}
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Move Down
                      </button>
                      {itinerary.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDay(item.day)}
                          className="border border-black px-2 py-1"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateDay(item.day, "title", e.target.value)}
                      placeholder={`Day ${item.day} heading *`}
                      className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                    />
                    {errors[`itinerary.${idx}.title`] && (
                      <p className="mt-1 text-xs font-bold">
                        Error: {errors[`itinerary.${idx}.title`]}
                      </p>
                    )}
                  </div>
                  <div>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) => updateDay(item.day, "description", e.target.value)}
                      placeholder="Day itinerary details *..."
                      className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                    />
                    {errors[`itinerary.${idx}.description`] && (
                      <p className="mt-1 text-xs font-bold">
                        Error: {errors[`itinerary.${idx}.description`]}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addDay}
              className="border border-black px-4 py-2 text-xs font-bold"
            >
              + Add Day
            </button>
          </fieldset>
        </div>
      )}

      {/* TAB 2: Inclusions, Exclusions, FAQs & Media */}
      {activeTab === "extras" && (
        <div className="space-y-6">
          <fieldset className="space-y-4 border border-black p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider">
              4. Inclusions, Exclusions &amp; Important Notes (one per line)
            </legend>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Inclusions</label>
                <textarea
                  rows={5}
                  value={inclusions}
                  onChange={(e) => setInclusions(e.target.value)}
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Exclusions</label>
                <textarea
                  rows={5}
                  value={exclusions}
                  onChange={(e) => setExclusions(e.target.value)}
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase">Important Information</label>
              <textarea
                rows={3}
                value={importantInfo}
                onChange={(e) => setImportantInfo(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
            </div>
          </fieldset>

          {/* Package FAQs Builder */}
          <fieldset className="space-y-4 border border-black p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider">
              5. Package-Specific FAQs ({faqs.length})
            </legend>
            <div className="space-y-3">
              {faqs.map((faq, idx) => (
                <div key={idx} className="space-y-2 border border-black p-3">
                  <div className="flex items-center justify-between text-xs">
                    <strong>FAQ #{idx + 1}</strong>
                    <button
                      type="button"
                      onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                      className="border border-black px-2 py-0.5"
                    >
                      Remove FAQ
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, question: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Question *"
                    className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
                  />
                  {errors[`faqs.${idx}.question`] && (
                    <p className="text-xs font-bold">Error: {errors[`faqs.${idx}.question`]}</p>
                  )}
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, answer: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Answer *"
                    className="w-full border border-black bg-white px-3 py-1.5 text-sm text-black"
                  />
                  {errors[`faqs.${idx}.answer`] && (
                    <p className="text-xs font-bold">Error: {errors[`faqs.${idx}.answer`]}</p>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
              className="border border-black px-3 py-1.5 text-xs font-bold"
            >
              + Add FAQ
            </button>
          </fieldset>

          {/* Images & Mandatory Alt Text */}
          <fieldset className="space-y-4 border border-black p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider">
              6. Cover &amp; Gallery Images (Alt Text Mandatory)
            </legend>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">Featured Image URL</label>
                <input
                  type="text"
                  value={featuredImage}
                  onChange={(e) => setFeaturedImage(e.target.value)}
                  placeholder="/uploads/cover.jpg or https://..."
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.featuredImage && (
                  <p className="mt-1 text-xs font-bold">Error: {errors.featuredImage}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase">
                  Featured Image Alt Text * (Mandatory)
                </label>
                <input
                  type="text"
                  value={featuredImageAlt}
                  onChange={(e) => setFeaturedImageAlt(e.target.value)}
                  placeholder="Descriptive alt text for cover image"
                  className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
                />
                {errors.featuredImageAlt && (
                  <p className="mt-1 text-xs font-bold">Error: {errors.featuredImageAlt}</p>
                )}
              </div>
            </div>

            <div className="border border-black p-4 text-xs">
              <label className="block font-bold uppercase">
                Upload Cover Image to /public/uploads/ (max 5 MB)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                disabled={uploadingImage}
                onChange={(e) => void handleCoverUpload(e)}
                className="mt-2 block text-xs"
              />
              {uploadingImage && <p className="mt-1">Uploading image...</p>}
            </div>

            <div className="space-y-3 border-t border-black pt-4">
              <p className="text-xs font-bold uppercase">Gallery Items ({galleryImages.length})</p>
              {galleryImages.map((g, idx) => (
                <div key={g.id} className="grid gap-2 border border-black p-3 md:grid-cols-4">
                  <input
                    type="text"
                    value={g.url}
                    onChange={(e) =>
                      setGalleryImages((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item)),
                      )
                    }
                    placeholder="Image URL"
                    className="border border-black bg-white px-2 py-1 text-xs text-black"
                  />
                  <input
                    type="text"
                    value={g.caption}
                    onChange={(e) =>
                      setGalleryImages((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, caption: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Caption / Alt text *"
                    className="border border-black bg-white px-2 py-1 text-xs text-black"
                  />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingImage}
                    onChange={(e) => void handleGalleryUpload(idx, e)}
                    className="text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="border border-black px-2 py-1 text-xs"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setGalleryImages((prev) => [
                    ...prev,
                    { id: `g-${Date.now()}`, url: "", caption: `${destination || "Trip"} photo` },
                  ])
                }
                className="border border-black px-3 py-1 text-xs font-bold"
              >
                + Add Gallery Item
              </button>
            </div>
          </fieldset>
        </div>
      )}

      {/* TAB 3: SEO */}
      {activeTab === "seo" && <SeoFieldsSection values={seo} onChange={setSeo} errors={errors} />}

      {/* TAB 4: Live Preview Before Publishing */}
      {activeTab === "preview" && (
        <div className="space-y-4 border border-black p-6 text-sm">
          <p className="border-b border-black pb-2 text-xs font-bold uppercase">
            Live Draft Preview — Unsaved changes reflected below
          </p>
          <div className="border border-black p-4">
            <p className="text-xs uppercase">
              {destination || "(Destination)"} · {region} · {duration} · Status: {status}
            </p>
            <h2 className="mt-1 text-2xl font-bold">{title || "(Untitled Package)"}</h2>
            <p className="mt-2">{shortDescription || "(Short description)"}</p>
            <p className="mt-2 text-xs">
              <strong>Pricing:</strong> {previewPrice} · <strong>Featured:</strong>{" "}
              {isFeatured ? "Yes" : "No"} · <strong>Strangers Camp:</strong>{" "}
              {isStrangersCamp ? "Yes" : "No"}
            </p>
          </div>
          <div className="border border-black p-4">
            <p className="text-xs font-bold uppercase">Itinerary ({itinerary.length} Days)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs">
              {itinerary.map((d) => (
                <li key={d.day}>
                  <strong>{d.title || `(Day ${d.day} title)`}</strong> — {d.description}
                </li>
              ))}
            </ol>
          </div>
          <div className="border border-black p-4 text-xs">
            <p className="font-bold uppercase">FAQs ({faqs.length})</p>
            {faqs.length === 0 ? (
              <p className="mt-1">No custom FAQs added yet.</p>
            ) : (
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {faqs.map((f, i) => (
                  <li key={i}>
                    <strong>{f.question}</strong> — {f.answer}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Publish & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-5">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label htmlFor="pkg-status" className="text-xs font-bold uppercase">
            Status:
          </label>
          <select
            id="pkg-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border border-black bg-white px-3 py-1.5 text-sm text-black"
          >
            {CMS_PACKAGE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <button
            type="button"
            disabled={saving}
            onClick={handleDiscard}
            className="border border-black px-3 py-2 text-xs disabled:opacity-40"
          >
            Discard Changes
          </button>
          {initial && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDuplicate()}
                className="border border-black px-3 py-2 text-xs disabled:opacity-40"
              >
                Duplicate
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="border border-black px-3 py-2 text-xs disabled:opacity-40"
              >
                Delete
              </button>
            </>
          )}
          <Link href="/cms/packages" className="border border-black px-3 py-2 text-xs">
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => void savePackage("Draft")}
            className="border border-black px-4 py-2 text-xs disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="border border-black px-5 py-2 text-xs font-bold disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save & Publish"}
          </button>
        </div>
      </div>
    </form>
  );
}
