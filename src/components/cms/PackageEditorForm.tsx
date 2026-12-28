"use client";

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Image as ImageIcon,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { StoredPackage } from "@/lib/cmsStore";
import type { ItineraryDay } from "@/data/package-details";
import { HOME_PAGE_DATA } from "@/data/home";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";
import { SITE_DATA } from "@/data/site";
import { formatZodErrors, packageInputSchema, slugify } from "@/lib/cmsValidation";
import { SeoFieldsSection, type SeoFormValues } from "@/components/cms/SeoFieldsSection";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSelect, type AdminSelectOption } from "@/components/admin/AdminSelect";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

type PackageEditorTab = "details" | "extras" | "seo" | "preview";

interface PackageEditorFormProps {
  initial?: StoredPackage | null;
}

const REGION_OPTIONS: AdminSelectOption[] = [
  { value: "Northeast India", label: "Northeast India" },
  { value: "Kerala", label: "Kerala" },
  { value: "Other Indian Destinations", label: "Other Indian Destinations" },
];

const hasValidImageSrc = (src?: string) =>
  Boolean(src && (src.startsWith("/uploads/") || src.startsWith("http://") || src.startsWith("https://")));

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
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<"discard" | "delete" | null>(null);

  const categoryOptions: AdminSelectOption[] = useMemo(
    () =>
      HOME_PAGE_DATA.travelExperiences.items.map((cat) => ({
        value: cat.slug,
        label: cat.title,
      })),
    [],
  );

  const statusOptions: AdminSelectOption[] = useMemo(
    () => CMS_PACKAGE_STATUSES.map((st) => ({ value: st, label: st })),
    [],
  );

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
        setNotice({ type: "error", text: data.error ?? "Image upload failed." });
        return null;
      }
      setNotice({ type: "success", text: `Uploaded image: ${data.item.filename}` });
      return data.item.url as string;
    } catch {
      setNotice({ type: "error", text: "Network error while uploading image." });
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

  const handleConfirmAction = async () => {
    if (confirmAction === "discard") {
      resetFormFields();
      setNotice({ type: "success", text: "Unsaved changes discarded." });
      setConfirmAction(null);
      return;
    }

    if (confirmAction === "delete" && initial && !savingRef.current) {
      savingRef.current = true;
      setSaving(true);
      try {
        const res = await fetch(`/api/packages/${initial.slug}`, { method: "DELETE" });
        if (res.ok) {
          router.refresh();
          router.push("/cms/packages");
        } else {
          setNotice({ type: "error", text: "Failed to delete package." });
        }
      } catch {
        setNotice({ type: "error", text: "Network error while deleting package." });
      } finally {
        savingRef.current = false;
        setSaving(false);
        setConfirmAction(null);
      }
    }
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
        setNotice({ type: "error", text: data.error ?? "Failed to duplicate package." });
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

  const savePackage = async (nextStatus: string) => {
    const now = Date.now();
    if (savingRef.current || now - lastSubmitAtRef.current < 500) return;
    setErrors({});
    setNotice(null);

    const parsedPrice = startingPrice.trim() === "" ? null : Number(startingPrice.trim());
    if (parsedPrice !== null && Number.isNaN(parsedPrice)) {
      setErrors({ startingPrice: "Enter a valid number or leave blank." });
      setNotice({ type: "error", text: "Please fix the validation errors below." });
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
      setNotice({
        type: "error",
        text: `Validation failed (${Object.keys(formatted).length} issue${Object.keys(formatted).length > 1 ? "s" : ""}). Fix highlighted fields before saving.`,
      });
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
        setNotice({ type: "error", text: data.error ?? "Failed to save package." });
        return;
      }
      setStatus(nextStatus);
      setNotice({
        type: "success",
        text: `Saved package "${data.package.title}" (${data.package.status}).`,
      });
      if (!initial) {
        resetFormFields();
      }
      router.refresh();
      if (!initial || data.package.slug !== initial.slug) {
        router.push(`/cms/packages/${data.package.slug}/edit`);
      }
    } catch {
      setNotice({ type: "error", text: "Network error while saving package." });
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

  const inputClass =
    "w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[#5b2d90]/15";
  const labelClass =
    "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]";

  const tabs: { id: PackageEditorTab; label: string }[] = [
    { id: "details", label: "1. Details & Itinerary" },
    { id: "extras", label: "2. Inclusions, FAQs & Media" },
    { id: "seo", label: "3. SEO & Open Graph" },
    { id: "preview", label: "4. Preview" },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="min-w-0 space-y-6">
      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-[var(--admin-radius-sm)] border px-4 py-2.5 text-xs font-medium ${
            notice.type === "error"
              ? "border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]"
              : "border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)] text-[var(--admin-success)]"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
            className="rounded p-0.5 opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {errorEntries.length > 0 && (
        <div
          role="alert"
          data-testid="validation-errors"
          aria-label="Validation errors"
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] p-4 text-xs text-[var(--admin-danger)]"
        >
          <p className="font-bold uppercase">Validation Errors ({errorEntries.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errorEntries.slice(0, 8).map(([key, msg]) => (
              <li key={key}>
                <code className="font-semibold">{key}</code>: {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-[var(--admin-radius-sm)] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white shadow-[var(--admin-shadow-sm)]"
                  : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Basic Info, Descriptions & Itinerary */}
      {activeTab === "details" && (
        <div className="space-y-6">
          <Card className="overflow-visible">
            <CardHeader className="border-b border-[var(--admin-border)] pb-4">
              <CardTitle className="text-base text-[var(--admin-text)]">
                Basic Information
              </CardTitle>
              <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                Core package details shown across listings, URLs, and CRM destination picker.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0">
                  <label className={labelClass}>Package Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g., Meghalaya Hills & Living Root Bridges"
                    className={inputClass}
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.title}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>URL Slug *</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="meghalaya-group-journey"
                    className={inputClass}
                  />
                  {errors.slug && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.slug}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Category</label>
                  <AdminSelect
                    ariaLabel="Package category"
                    value={categorySlug}
                    onChange={setCategorySlug}
                    options={categoryOptions}
                  />
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Destination *</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g., Meghalaya"
                    className={inputClass}
                  />
                  {errors.destination && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.destination}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Region</label>
                  <AdminSelect
                    ariaLabel="Package region"
                    value={region}
                    onChange={(val) => setRegion(val as StoredPackage["region"])}
                    options={REGION_OPTIONS}
                  />
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Duration *</label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g., 6 Days / 5 Nights"
                    className={inputClass}
                  />
                  {errors.duration && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.duration}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Starting Price (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value)}
                    placeholder="Leave blank → Enquire for pricing"
                    className={inputClass}
                  />
                  {errors.startingPrice && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.startingPrice}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Upcoming Departure (optional)</label>
                  <input
                    type="text"
                    value={upcomingDeparture}
                    onChange={(e) => setUpcomingDeparture(e.target.value)}
                    placeholder="e.g., Upcoming batch — Dates on enquiry"
                    className={inputClass}
                  />
                </div>

                <div className="min-w-0">
                  <label className={labelClass}>Publish Date (optional)</label>
                  <input
                    type="date"
                    value={publishDate}
                    onChange={(e) => setPublishDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 px-3 py-2 text-xs font-medium text-[var(--admin-text)]">
                  <input
                    type="checkbox"
                    checked={isStrangersCamp}
                    onChange={(e) => setIsStrangersCamp(e.target.checked)}
                    className="h-4 w-4 accent-[var(--admin-primary)]"
                  />
                  <span>Strangers Camp Eligible</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-accent-soft)]/70 px-3 py-2 text-xs font-medium text-[var(--admin-accent-text)]">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--admin-primary)]"
                  />
                  <Star className={`h-3.5 w-3.5 ${isFeatured ? "fill-current" : ""}`} aria-hidden="true" />
                  <span>Featured on Homepage</span>
                </label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--admin-border)] pb-4">
              <CardTitle className="text-base text-[var(--admin-text)]">Descriptions</CardTitle>
              <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                Short listing summary and full overview paragraphs for the package detail page.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div>
                <label className={labelClass}>
                  Short Description * ({shortDescription.length}/400)
                </label>
                <textarea
                  rows={2}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className={inputClass}
                />
                {errors.summary && (
                  <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                    {errors.summary}
                  </p>
                )}
              </div>
              <div>
                <label className={labelClass}>
                  Full Overview * (separate paragraphs with blank lines)
                </label>
                <textarea
                  rows={4}
                  value={fullDescription}
                  onChange={(e) => setFullDescription(e.target.value)}
                  className={inputClass}
                />
                {errors.overview && (
                  <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                    {errors.overview}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-4">
              <div>
                <CardTitle className="text-base text-[var(--admin-text)]">
                  Day-wise Itinerary ({itinerary.length} {itinerary.length === 1 ? "Day" : "Days"})
                </CardTitle>
                <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                  Build and reorder the day-by-day travel plan.
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={addDay}
                className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Day
              </button>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              {errors.itinerary && (
                <p className="text-xs font-medium text-[var(--admin-danger)]">{errors.itinerary}</p>
              )}

              {itinerary.map((item, idx) => (
                <div
                  key={item.day}
                  className="space-y-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--admin-primary)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                      Day {item.day}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label={`Move day ${item.day} up`}
                        onClick={() => moveDay(idx, -1)}
                        className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 text-[var(--admin-text)] hover:border-[var(--admin-primary)] disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === itinerary.length - 1}
                        aria-label={`Move day ${item.day} down`}
                        onClick={() => moveDay(idx, 1)}
                        className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 text-[var(--admin-text)] hover:border-[var(--admin-primary)] disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {itinerary.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove day ${item.day}`}
                          onClick={() => removeDay(item.day)}
                          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] p-1.5 text-[var(--admin-danger)] hover:opacity-85"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
                      className={inputClass}
                    />
                    {errors[`itinerary.${idx}.title`] && (
                      <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                        {errors[`itinerary.${idx}.title`]}
                      </p>
                    )}
                  </div>
                  <div>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) => updateDay(item.day, "description", e.target.value)}
                      placeholder="Day itinerary details *..."
                      className={inputClass}
                    />
                    {errors[`itinerary.${idx}.description`] && (
                      <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                        {errors[`itinerary.${idx}.description`]}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: Inclusions, Exclusions, FAQs & Media */}
      {activeTab === "extras" && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-[var(--admin-border)] pb-4">
              <CardTitle className="text-base text-[var(--admin-text)]">
                Inclusions, Exclusions &amp; Notes
              </CardTitle>
              <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                Enter one bullet point per line.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Inclusions</label>
                  <textarea
                    rows={5}
                    value={inclusions}
                    onChange={(e) => setInclusions(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Exclusions</label>
                  <textarea
                    rows={5}
                    value={exclusions}
                    onChange={(e) => setExclusions(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Important Information</label>
                <textarea
                  rows={3}
                  value={importantInfo}
                  onChange={(e) => setImportantInfo(e.target.value)}
                  className={inputClass}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-4">
              <div>
                <CardTitle className="text-base text-[var(--admin-text)]">
                  Package FAQs ({faqs.length})
                </CardTitle>
                <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                  Optional trip-specific questions shown on the package page.
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
                className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add FAQ
              </button>
            </CardHeader>
            <CardContent className="space-y-3 pt-5">
              {faqs.length === 0 ? (
                <p className="text-xs text-[var(--admin-text-muted)]">
                  No custom FAQs added yet. Click &quot;Add FAQ&quot; to include trip-specific
                  questions.
                </p>
              ) : (
                faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/40 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--admin-primary)]">
                        FAQ #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-2 py-1 text-[11px] font-medium text-[var(--admin-danger)]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Remove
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
                      className={inputClass}
                    />
                    {errors[`faqs.${idx}.question`] && (
                      <p className="text-xs font-medium text-[var(--admin-danger)]">
                        {errors[`faqs.${idx}.question`]}
                      </p>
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
                      className={inputClass}
                    />
                    {errors[`faqs.${idx}.answer`] && (
                      <p className="text-xs font-medium text-[var(--admin-danger)]">
                        {errors[`faqs.${idx}.answer`]}
                      </p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--admin-border)] pb-4">
              <CardTitle className="text-base text-[var(--admin-text)]">
                Cover &amp; Gallery Media
              </CardTitle>
              <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                Alt text is mandatory for accessibility and SEO.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0">
                  <label className={labelClass}>Featured Image URL</label>
                  <input
                    type="text"
                    value={featuredImage}
                    onChange={(e) => setFeaturedImage(e.target.value)}
                    placeholder="/uploads/cover.jpg or https://..."
                    className={inputClass}
                  />
                  {errors.featuredImage && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.featuredImage}
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  <label className={labelClass}>Featured Image Alt Text * (Mandatory)</label>
                  <input
                    type="text"
                    value={featuredImageAlt}
                    onChange={(e) => setFeaturedImageAlt(e.target.value)}
                    placeholder="Descriptive alt text for cover image"
                    className={inputClass}
                  />
                  {errors.featuredImageAlt && (
                    <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                      {errors.featuredImageAlt}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-[var(--admin-radius-md)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)]">
                    {hasValidImageSrc(featuredImage) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={featuredImage}
                        alt={featuredImageAlt || "Cover preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--admin-text)]">Upload Cover Image</p>
                    <p className="text-[var(--admin-text-muted)]">JPEG, PNG, WebP, GIF, AVIF · max 5 MB</p>
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingImage ? "Uploading..." : "Choose File"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingImage}
                    onChange={(e) => void handleCoverUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="space-y-3 border-t border-[var(--admin-border)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text)]">
                    Gallery Items ({galleryImages.length})
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryImages((prev) => [
                        ...prev,
                        { id: `g-${Date.now()}`, url: "", caption: `${destination || "Trip"} photo` },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--admin-primary)] hover:border-[var(--admin-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Gallery Item
                  </button>
                </div>

                {galleryImages.map((g, idx) => (
                  <div
                    key={g.id}
                    className="grid gap-2.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/40 p-3 md:grid-cols-12 md:items-center"
                  >
                    <input
                      type="text"
                      value={g.url}
                      onChange={(e) =>
                        setGalleryImages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item)),
                        )
                      }
                      placeholder="Image URL"
                      className={`${inputClass} md:col-span-4`}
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
                      className={`${inputClass} md:col-span-4`}
                    />
                    <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-2 text-xs font-medium text-[var(--admin-primary)] hover:border-[var(--admin-primary)] md:col-span-3">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Upload
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        disabled={uploadingImage}
                        onChange={(e) => void handleGalleryUpload(idx, e)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      aria-label="Remove gallery item"
                      onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex items-center justify-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] p-2 text-[var(--admin-danger)] md:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: SEO */}
      {activeTab === "seo" && (
        <SeoFieldsSection variant="admin" values={seo} onChange={setSeo} errors={errors} />
      )}

      {/* TAB 4: Live Preview */}
      {activeTab === "preview" && (
        <Card>
          <CardHeader className="border-b border-[var(--admin-border)] pb-4">
            <CardTitle className="text-base text-[var(--admin-text)]">
              Live Draft Preview
            </CardTitle>
            <CardDescription className="text-xs text-[var(--admin-text-muted)]">
              Unsaved changes are reflected below before you publish.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5 text-sm">
            <div className="rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-primary)]">
                {destination || "(Destination)"} · {region} · {duration} · Status: {status}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[var(--admin-text)]">
                {title || "(Untitled Package)"}
              </h2>
              <p className="mt-2 text-[var(--admin-text-muted)]">
                {shortDescription || "(Short description)"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-[var(--admin-surface)] px-2.5 py-1 font-semibold text-[var(--admin-text)]">
                  Pricing: {previewPrice}
                </span>
                {isFeatured && (
                  <span className="rounded-full bg-[var(--admin-accent-soft)] px-2.5 py-1 font-semibold text-[var(--admin-accent-text)]">
                    Featured
                  </span>
                )}
                {isStrangersCamp && (
                  <span className="rounded-full bg-[var(--admin-primary-soft)] px-2.5 py-1 font-semibold text-[var(--admin-primary)]">
                    Strangers Camp
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text)]">
                Itinerary ({itinerary.length} Days)
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs text-[var(--admin-text-muted)]">
                {itinerary.map((d) => (
                  <li key={d.day}>
                    <strong className="text-[var(--admin-text)]">
                      {d.title || `(Day ${d.day} title)`}
                    </strong>{" "}
                    — {d.description}
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] p-4 text-xs">
              <p className="font-bold uppercase tracking-wide text-[var(--admin-text)]">
                FAQs ({faqs.length})
              </p>
              {faqs.length === 0 ? (
                <p className="mt-1 text-[var(--admin-text-muted)]">No custom FAQs added yet.</p>
              ) : (
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[var(--admin-text-muted)]">
                  {faqs.map((f, i) => (
                    <li key={i}>
                      <strong className="text-[var(--admin-text)]">{f.question}</strong> —{" "}
                      {f.answer}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Bar */}
      <Card className="overflow-visible">
        <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
              Status
            </span>
            <AdminSelect
              ariaLabel="Package publish status"
              value={status}
              onChange={setStatus}
              options={statusOptions}
              direction="up"
              className="w-44"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction("discard")}
              className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-xs font-medium text-[var(--admin-text-muted)] transition-colors hover:bg-[var(--admin-surface-creme)] disabled:opacity-40"
            >
              Discard
            </button>
            {initial && (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDuplicate()}
                  className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-xs font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)] disabled:opacity-40"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Duplicate
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmAction("delete")}
                  className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--admin-danger)] transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </>
            )}
            <Link
              href="/cms/packages"
              className="inline-flex items-center justify-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-2 text-xs font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-border)]/40"
            >
              Cancel
            </Link>
            <button
              type="button"
              disabled={saving}
              onClick={() => void savePackage("Draft")}
              className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-primary)] bg-[var(--admin-primary-soft)] px-4 py-2 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white disabled:opacity-40"
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-5 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
            >
              {saving ? "Saving..." : "Save & Publish"}
            </button>
          </div>
        </CardContent>
      </Card>

      <ConfirmModal
        open={confirmAction !== null}
        title={confirmAction === "delete" ? "Delete travel package?" : "Discard unsaved changes?"}
        message={
          confirmAction === "delete" && initial
            ? `Permanently delete "${initial.title}" from PostgreSQL? This action cannot be undone.`
            : "Revert all unsaved edits in this form back to the last saved version?"
        }
        confirmLabel={confirmAction === "delete" ? "Delete" : "Discard"}
        danger={confirmAction === "delete"}
        busy={saving}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => void handleConfirmAction()}
      />
    </form>
  );
}
