"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CmsBannerItem } from "@/data/cms";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export function CmsBannerManager({ initialBanners }: { initialBanners: CmsBannerItem[] }) {
  const router = useRouter();
  const [banners, setBanners] = useState<CmsBannerItem[]>(initialBanners);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [headline, setHeadline] = useState("");
  const [subheadline, setSubheadline] = useState("");
  const [ctaText, setCtaText] = useState("Explore Journeys");
  const [ctaLink, setCtaLink] = useState("/packages");
  const [desktopImage, setDesktopImage] = useState("/images/hero-new-desktop.jpg");
  const [mobileImage, setMobileImage] = useState("/images/hero-new-mobile.jpg");
  const [altText, setAltText] = useState("");
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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
    setNotice(`Editing banner "${banner.headline}"`);
  };

  const moveBanner = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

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
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (banner: CmsBannerItem) => {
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
      }
    } finally {
      setBusy(false);
    }
  };

  const deleteBanner = async (banner: CmsBannerItem) => {
    if (!window.confirm(`Delete banner "${banner.headline}"?`)) return;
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
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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
      resetForm();
      setNotice(editingId ? "Banner updated." : "New banner added.");
      router.refresh();
    } catch {
      setNotice("Network error while saving banner.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Existing Banners */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold">Active &amp; Scheduled Hero Banners ({banners.length})</h2>
        {banners.map((banner, index) => (
          <article key={banner.id} className="border border-black p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs uppercase">
                  Order #{index + 1} · Status:{" "}
                  <strong>{banner.active ? "Active" : "Inactive"}</strong>
                </p>
                <h3 className="text-lg font-bold">{banner.headline}</h3>
                <p className="text-sm">{banner.subheadline}</p>
                <p className="text-xs">
                  <strong>CTA:</strong> {banner.ctaText} → <code>{banner.ctaLink}</code>
                </p>
                <p className="text-xs">
                  <strong>Desktop:</strong> <code>{banner.desktopImage}</code> ·{" "}
                  <strong>Mobile:</strong> <code>{banner.mobileImage}</code>
                </p>
                <p className="text-xs">
                  <strong>Alt Text:</strong> {banner.altText}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  disabled={busy || index === 0}
                  onClick={() => void moveBanner(index, -1)}
                  className="border border-black px-2 py-1 disabled:opacity-40"
                >
                  Move Up
                </button>
                <button
                  type="button"
                  disabled={busy || index === banners.length - 1}
                  onClick={() => void moveBanner(index, 1)}
                  className="border border-black px-2 py-1 disabled:opacity-40"
                >
                  Move Down
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => startEdit(banner)}
                  className="border border-black px-2 py-1 font-bold"
                >
                  Edit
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
        ))}
      </div>

      {/* Add / Edit Banner Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4 border border-black p-5">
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

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Headline *</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Banner headline"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.headline && <p className="mt-1 text-xs font-bold">Error: {errors.headline}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Subheadline</label>
            <input
              type="text"
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              placeholder="Supporting banner copy"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">CTA Label</label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">CTA Link</label>
            <input
              type="text"
              value={ctaLink}
              onChange={(e) => setCtaLink(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.ctaLink && <p className="mt-1 text-xs font-bold">Error: {errors.ctaLink}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Desktop Image URL *</label>
            <input
              type="text"
              value={desktopImage}
              onChange={(e) => setDesktopImage(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.desktopImage && (
              <p className="mt-1 text-xs font-bold">Error: {errors.desktopImage}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Mobile Image URL *</label>
            <input
              type="text"
              value={mobileImage}
              onChange={(e) => setMobileImage(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.mobileImage && (
              <p className="mt-1 text-xs font-bold">Error: {errors.mobileImage}</p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Image Alt Text * (Mandatory)
          </label>
          <input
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

        <button
          type="submit"
          disabled={busy}
          className="border border-black px-5 py-2 text-sm font-bold disabled:opacity-40"
        >
          {busy ? "Saving..." : editingId ? "Update Banner" : "+ Add Banner"}
        </button>
      </form>
    </div>
  );
}
