"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CmsBannerItem } from "@/data/cms";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export function CmsBannerManager({ initialBanners }: { initialBanners: CmsBannerItem[] }) {
  const router = useRouter();
  const [banners, setBanners] = useState<CmsBannerItem[]>(initialBanners);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [headline, setHeadline] = useState("");
  const [subheadline, setSubheadline] = useState("");
  const [ctaText, setCtaText] = useState("Explore Journeys");
  const [ctaLink, setCtaLink] = useState("/packages");
  const [desktopImage, setDesktopImage] = useState("/images/hero-new-desktop.jpg");
  const [mobileImage, setMobileImage] = useState("/images/hero-new-mobile.jpg");
  const [altText, setAltText] = useState("");
  const [active, setActive] = useState(true);
  const [uploadingSlot, setUploadingSlot] = useState<"desktop" | "mobile" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const busyRef = useRef(false);
  const lastSubmitRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    fetch("/api/banners", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && Array.isArray(data?.banners)) {
          setBanners(data.banners);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const primaryActiveBannerId = useMemo(
    () => banners.find((b) => b.active)?.id ?? null,
    [banners],
  );

  const filteredBanners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return banners.filter((b) => {
      if (statusFilter === "active" && !b.active) return false;
      if (statusFilter === "inactive" && b.active) return false;
      if (
        q &&
        !`${b.headline} ${b.subheadline} ${b.ctaText} ${b.ctaLink} ${b.altText}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [banners, search, statusFilter]);

  const hasFilters = search.trim() !== "" || statusFilter !== "all";
  const activeCount = banners.filter((b) => b.active).length;

  const resetForm = () => {
    setEditingId(null);
    setHeadline("");
    setSubheadline("");
    setCtaText("Explore Journeys");
    setCtaLink("/packages");
    setDesktopImage("/images/hero-new-desktop.jpg");
    setMobileImage("/images/hero-new-mobile.jpg");
    setAltText("");
    setActive(true);
    setErrors({});
  };

  const startEdit = (banner: CmsBannerItem) => {
    setEditingId(banner.id);
    setHeadline(banner.headline);
    setSubheadline(banner.subheadline);
    setCtaText(banner.ctaText);
    setCtaLink(banner.ctaLink);
    setDesktopImage(banner.desktopImage);
    setMobileImage(banner.mobileImage);
    setAltText(banner.altText);
    setActive(banner.active);
    setErrors({});
    setNotice(`Editing banner "${banner.headline}".`);
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    slot: "desktop" | "mobile",
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const alt = altText.trim() || `${headline || "Homepage hero"} ${slot} banner image`;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", alt);
    formData.append("usedIn", `Hero Banner (${slot}): ${headline || "New Banner"}`);

    setUploadingSlot(slot);
    setNotice(null);
    try {
      const res = await fetch("/api/media", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setErrors((prev) => ({ ...prev, ...(data.fieldErrors ?? {}) }));
        setNotice(data.error ?? "Banner image upload failed.");
        return;
      }
      if (slot === "desktop") {
        setDesktopImage(data.item.url);
      } else {
        setMobileImage(data.item.url);
      }
      if (!altText.trim()) setAltText(alt);
      setNotice(`Uploaded ${slot} banner image: ${data.item.filename}`);
    } catch {
      setNotice("Network error while uploading banner image.");
    } finally {
      setUploadingSlot(null);
    }
  };

  const moveBanner = async (bannerId: string, direction: -1 | 1) => {
    if (busyRef.current) return;
    const index = banners.findIndex((b) => b.id === bannerId);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= banners.length) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((b) => b.id) }),
      });
      const data = await res.json();
      if (res.ok) {
        setBanners(data.banners);
        setNotice("Banner order saved.");
        router.refresh();
      } else {
        setNotice(data.error ?? "Failed to reorder banners.");
      }
    } catch {
      setNotice("Network error while reordering banners.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const toggleActive = async (banner: CmsBannerItem) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/banners/${banner.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...banner, active: !banner.active }),
      });
      const data = await res.json();
      if (res.ok) {
        setBanners(data.banners);
        setNotice(`Banner "${banner.headline}" ${!banner.active ? "activated" : "deactivated"}.`);
        router.refresh();
      } else {
        setNotice(data.error ?? "Failed to update banner status.");
      }
    } catch {
      setNotice("Network error while updating banner status.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const duplicateBanner = async (banner: CmsBannerItem) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: `${banner.headline} (Copy)`,
          subheadline: banner.subheadline,
          ctaText: banner.ctaText,
          ctaLink: banner.ctaLink,
          desktopImage: banner.desktopImage,
          mobileImage: banner.mobileImage,
          altText: banner.altText,
          active: false,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setBanners(data.banners);
        setNotice(`Duplicated banner as inactive: "${banner.headline} (Copy)".`);
        router.refresh();
      } else {
        setNotice(data.error ?? "Failed to duplicate banner.");
      }
    } catch {
      setNotice("Network error while duplicating banner.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const deleteBanner = async (banner: CmsBannerItem) => {
    if (busyRef.current) return;
    if (!window.confirm(`Delete banner "${banner.headline}"?`)) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/banners/${banner.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setBanners(data.banners);
        if (editingId === banner.id) resetForm();
        setNotice(`Deleted banner "${banner.headline}".`);
        router.refresh();
      } else {
        setNotice(data.error ?? "Failed to delete banner.");
      }
    } catch {
      setNotice("Network error while deleting banner.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (busyRef.current || now - lastSubmitRef.current < 500) return;

    setErrors({});
    setNotice(null);

    const payload = {
      headline,
      subheadline,
      ctaText,
      ctaLink,
      desktopImage,
      mobileImage,
      altText,
      active,
    };

    const parsed = bannerInputSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error));
      setNotice("Please fix the banner validation errors below.");
      return;
    }

    busyRef.current = true;
    lastSubmitRef.current = now;
    setBusy(true);
    try {
      const endpoint = editingId ? `/api/banners/${editingId}` : "/api/banners";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setNotice(data.error ?? "Failed to save banner.");
        return;
      }
      setBanners(data.banners);
      const wasEditing = Boolean(editingId);
      resetForm();
      setNotice(wasEditing ? "Banner updated." : "New banner added.");
      router.refresh();
    } catch {
      setNotice("Network error while saving banner.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const errorEntries = Object.entries(errors);

  return (
    <div className="space-y-8">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Filter & Summary Bar */}
      <div className="space-y-4 border border-black p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <input
            type="text"
            aria-label="Search banners"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search banner headline, subheadline, or CTA..."
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <select
            aria-label="Filter banners by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black pt-3 text-xs">
          <span>
            Showing <strong>{filteredBanners.length}</strong> of {banners.length} banners ·{" "}
            <strong>{activeCount}</strong> active (first active banner is shown live on the homepage)
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="border border-black px-2 py-0.5 underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Existing Banners */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold">
          Active &amp; Scheduled Hero Banners ({filteredBanners.length})
        </h2>

        {filteredBanners.length === 0 ? (
          <div className="border border-black p-6 text-center text-sm">
            <p className="font-bold">No hero banners match your current filters.</p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
                className="mt-3 border border-black px-3 py-1 text-xs font-bold"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          filteredBanners.map((banner) => {
            const globalIndex = banners.findIndex((b) => b.id === banner.id);
            const isPrimaryLive = banner.id === primaryActiveBannerId;

            return (
              <article key={banner.id} className="border border-black p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex flex-wrap gap-4">
                    <div className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden border border-black text-[10px]">
                      {banner.desktopImage?.startsWith("/uploads/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={banner.desktopImage}
                          alt={banner.altText}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>[Hero Image]</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs uppercase">
                        Order #{globalIndex + 1} · Status:{" "}
                        <strong>{banner.active ? "Active" : "Inactive"}</strong>
                        {isPrimaryLive && (
                          <span className="ml-2 border border-black px-1.5 py-0.5 font-bold">
                            LIVE ON HOMEPAGE
                          </span>
                        )}
                      </p>
                      <h3 className="text-lg font-bold">{banner.headline}</h3>
                      {banner.subheadline && <p className="text-sm">{banner.subheadline}</p>}
                      <p className="text-xs">
                        <strong>CTA:</strong> {banner.ctaText || "—"} →{" "}
                        <code>{banner.ctaLink || "—"}</code>
                      </p>
                      <p className="text-xs">
                        <strong>Desktop:</strong> <code>{banner.desktopImage}</code> ·{" "}
                        <strong>Mobile:</strong> <code>{banner.mobileImage}</code>
                      </p>
                      <p className="text-xs">
                        <strong>Alt Text:</strong> {banner.altText}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      disabled={busy || globalIndex <= 0}
                      onClick={() => void moveBanner(banner.id, -1)}
                      className="border border-black px-2 py-1 disabled:opacity-40"
                    >
                      Move Up
                    </button>
                    <button
                      type="button"
                      disabled={busy || globalIndex === banners.length - 1}
                      onClick={() => void moveBanner(banner.id, 1)}
                      className="border border-black px-2 py-1 disabled:opacity-40"
                    >
                      Move Down
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(banner)}
                      className="border border-black px-2 py-1 font-bold disabled:opacity-40"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void duplicateBanner(banner)}
                      className="border border-black px-2 py-1 disabled:opacity-40"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleActive(banner)}
                      className="border border-black px-2 py-1 disabled:opacity-40"
                    >
                      {banner.active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void deleteBanner(banner)}
                      className="border border-black px-2 py-1 disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add / Edit Banner Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
        className="space-y-4 border border-black p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {editingId ? "Edit Hero Banner" : "Add New Hero Banner"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-black px-3 py-1 text-xs"
            >
              Cancel Edit
            </button>
          )}
        </div>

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

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="banner-headline" className="mb-1 block text-xs font-bold uppercase">
              Headline *
            </label>
            <input
              id="banner-headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Banner headline"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.headline && <p className="mt-1 text-xs font-bold">Error: {errors.headline}</p>}
          </div>
          <div>
            <label htmlFor="banner-subheadline" className="mb-1 block text-xs font-bold uppercase">
              Subheadline
            </label>
            <input
              id="banner-subheadline"
              type="text"
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              placeholder="Supporting banner copy"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="banner-cta-text" className="mb-1 block text-xs font-bold uppercase">
              CTA Label
            </label>
            <input
              id="banner-cta-text"
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="banner-cta-link" className="mb-1 block text-xs font-bold uppercase">
              CTA Link
            </label>
            <input
              id="banner-cta-link"
              type="text"
              value={ctaLink}
              onChange={(e) => setCtaLink(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.ctaLink && <p className="mt-1 text-xs font-bold">Error: {errors.ctaLink}</p>}
          </div>
          <div>
            <label
              htmlFor="banner-desktop-image"
              className="mb-1 block text-xs font-bold uppercase"
            >
              Desktop Image URL *
            </label>
            <input
              id="banner-desktop-image"
              type="text"
              value={desktopImage}
              onChange={(e) => setDesktopImage(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.desktopImage && (
              <p className="mt-1 text-xs font-bold">Error: {errors.desktopImage}</p>
            )}
            <label htmlFor="banner-desktop-upload" className="mt-2 block text-xs font-bold">
              Or Upload Desktop Image (max 5 MB):
            </label>
            <input
              id="banner-desktop-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              disabled={uploadingSlot !== null}
              onChange={(e) => void handleImageUpload(e, "desktop")}
              className="mt-1 block text-xs"
            />
            {uploadingSlot === "desktop" && <p className="mt-1 text-xs">Uploading desktop image...</p>}
          </div>
          <div>
            <label htmlFor="banner-mobile-image" className="mb-1 block text-xs font-bold uppercase">
              Mobile Image URL *
            </label>
            <input
              id="banner-mobile-image"
              type="text"
              value={mobileImage}
              onChange={(e) => setMobileImage(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.mobileImage && (
              <p className="mt-1 text-xs font-bold">Error: {errors.mobileImage}</p>
            )}
            <label htmlFor="banner-mobile-upload" className="mt-2 block text-xs font-bold">
              Or Upload Mobile Image (max 5 MB):
            </label>
            <input
              id="banner-mobile-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              disabled={uploadingSlot !== null}
              onChange={(e) => void handleImageUpload(e, "mobile")}
              className="mt-1 block text-xs"
            />
            {uploadingSlot === "mobile" && <p className="mt-1 text-xs">Uploading mobile image...</p>}
          </div>
        </div>

        <div>
          <label htmlFor="banner-alt-text" className="mb-1 block text-xs font-bold uppercase">
            Image Alt Text * (Mandatory)
          </label>
          <input
            id="banner-alt-text"
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Describe the hero photograph for accessibility & SEO"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {errors.altText && <p className="mt-1 text-xs font-bold">Error: {errors.altText}</p>}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          <span>Active on homepage</span>
        </label>

        {/* Live Hero Wireframe Preview */}
        <div className="border border-black p-4">
          <p className="mb-2 text-xs font-bold uppercase">Live Homepage Hero Preview</p>
          <div className="grid gap-4 md:grid-cols-2 md:items-center">
            <div className="space-y-2">
              <p className="text-xl font-bold">{headline || "[Banner Headline]"}</p>
              <p className="text-xs">{subheadline || "[Supporting copy]"}</p>
              <span className="inline-block border border-black px-3 py-1.5 text-xs font-bold">
                {ctaText || "Explore Journeys"} → {ctaLink || "/packages"}
              </span>
            </div>
            <div className="flex h-36 items-center justify-center overflow-hidden border border-black text-xs">
              {desktopImage?.startsWith("/uploads/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={desktopImage}
                  alt={altText || "Banner desktop preview"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>[{altText || desktopImage || "Hero Image Placeholder"}]</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy || uploadingSlot !== null}
            className="border border-black px-5 py-2 text-sm font-bold disabled:opacity-40"
          >
            {busy ? "Saving..." : editingId ? "Update Banner" : "+ Add Banner"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={resetForm}
            className="border border-black px-4 py-2 text-sm disabled:opacity-40"
          >
            Reset Form
          </button>
        </div>
      </form>
    </div>
  );
}
