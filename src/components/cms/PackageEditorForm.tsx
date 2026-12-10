"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StoredPackage } from "@/lib/cmsStore";
import type { ItineraryDay } from "@/data/package-details";
import { HOME_PAGE_DATA } from "@/data/home";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";
import { SITE_DATA } from "@/data/site";
import { formatZodErrors, packageInputSchema, slugify } from "@/lib/cmsValidation";
import { SeoFieldsSection, type SeoFormValues } from "@/components/cms/SeoFieldsSection";

interface PackageEditorFormProps {
  initial?: StoredPackage | null;
}

export function PackageEditorForm({ initial }: PackageEditorFormProps) {
  const router = useRouter();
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

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const alt = featuredImageAlt.trim() || `${destination || title || "Travel package"} cover photo`;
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
        return;
      }
      setFeaturedImage(data.item.url);
      if (!featuredImageAlt.trim()) setFeaturedImageAlt(alt);
      setNotice(`Uploaded cover image: ${data.item.filename}`);
    } catch {
      setNotice("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const savePackage = async (nextStatus: string) => {
    setErrors({});
    setNotice(null);

    const parsedPrice =
      startingPrice.trim() === "" ? null : Number(startingPrice.trim());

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
      featuredImage,
      featuredImageAlt,
      galleryImages,
      seo,
    };

    const parsed = packageInputSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error));
      setNotice("Please fix the highlighted validation errors before saving.");
      return;
    }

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
      router.refresh();
      if (!initial || data.package.slug !== initial.slug) {
        router.push(`/cms/packages/${data.package.slug}/edit`);
      }
    } catch {
      setNotice("Network error while saving package.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void savePackage(status === "Draft" ? "Published" : status);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-4 text-sm">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* 1. Basic Information */}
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
            {errors.duration && <p className="mt-1 text-xs font-bold">Error: {errors.duration}</p>}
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

      {/* 2. Descriptions */}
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
          {errors.overview && <p className="mt-1 text-xs font-bold">Error: {errors.overview}</p>}
        </div>
      </fieldset>

      {/* 3. Day-wise Itinerary Builder */}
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

      {/* 4. Inclusions, Exclusions & Important Notes */}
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

      {/* 5. Images & Mandatory Alt Text */}
      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          5. Images &amp; Mandatory Alt Text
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
            Upload Cover Image directly to /public/uploads/ (max 5 MB)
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

        <div className="space-y-2 border-t border-black pt-4">
          <p className="text-xs font-bold uppercase">Gallery Items ({galleryImages.length})</p>
          {galleryImages.map((g, idx) => (
            <div key={g.id} className="grid gap-2 md:grid-cols-3">
              <input
                type="text"
                value={g.url}
                onChange={(e) =>
                  setGalleryImages((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, url: e.target.value } : item)),
                  )
                }
                placeholder="Image URL (optional)"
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
            className="border border-black px-3 py-1 text-xs"
          >
            + Add Gallery Item
          </button>
        </div>
      </fieldset>

      {/* 6. SEO */}
      <SeoFieldsSection values={seo} onChange={setSeo} errors={errors} />

      {/* Publish Settings */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-5">
        <div className="flex items-center gap-3 text-sm">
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

        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/cms/packages" className="border border-black px-4 py-2">
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => void savePackage("Draft")}
            className="border border-black px-4 py-2 disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="border border-black px-5 py-2 font-bold disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save & Publish"}
          </button>
        </div>
      </div>
    </form>
  );
}
