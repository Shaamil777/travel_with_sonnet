"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Image as ImageIcon,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { CmsBannerItem } from "@/data/cms";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSelect, type AdminSelectOption } from "@/components/admin/AdminSelect";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

const STATUS_FILTER_OPTIONS: AdminSelectOption[] = [
  { value: "all", label: "All Statuses" },
  { value: "active", label: "Active Only" },
  { value: "inactive", label: "Inactive Only" },
];

const hasValidImageSrc = (src?: string) =>
  Boolean(src && (src.startsWith("/uploads/") || src.startsWith("http://") || src.startsWith("https://")));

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
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CmsBannerItem | null>(null);

  const busyRef = useRef(false);
  const lastSubmitRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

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
  const inactiveCount = banners.length - activeCount;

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
    setNotice({ type: "success", text: `Editing banner "${banner.headline}".` });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
        setNotice({ type: "error", text: data.error ?? "Banner image upload failed." });
        return;
      }
      if (slot === "desktop") {
        setDesktopImage(data.item.url);
      } else {
        setMobileImage(data.item.url);
      }
      if (!altText.trim()) setAltText(alt);
      setNotice({ type: "success", text: `Uploaded ${slot} banner image: ${data.item.filename}` });
    } catch {
      setNotice({ type: "error", text: "Network error while uploading banner image." });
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
        setNotice({ type: "success", text: "Banner display order saved." });
        router.refresh();
      } else {
        setNotice({ type: "error", text: data.error ?? "Failed to reorder banners." });
      }
    } catch {
      setNotice({ type: "error", text: "Network error while reordering banners." });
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
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !banner.active }),
      });
      const data = await res.json();
      if (res.ok) {
        setBanners(data.banners);
        setNotice({
          type: "success",
          text: `Banner "${banner.headline}" ${!banner.active ? "activated" : "deactivated"}.`,
        });
        router.refresh();
      } else {
        setNotice({ type: "error", text: data.error ?? "Failed to update banner status." });
      }
    } catch {
      setNotice({ type: "error", text: "Network error while updating banner status." });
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
        setNotice({
          type: "success",
          text: `Duplicated banner as inactive: "${banner.headline} (Copy)".`,
        });
        router.refresh();
      } else {
        setNotice({ type: "error", text: data.error ?? "Failed to duplicate banner." });
      }
    } catch {
      setNotice({ type: "error", text: "Network error while duplicating banner." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const confirmDeleteBanner = async () => {
    if (!deleteTarget || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/banners/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setBanners(data.banners);
        if (editingId === deleteTarget.id) resetForm();
        setNotice({ type: "success", text: `Deleted banner "${deleteTarget.headline}".` });
        router.refresh();
      } else {
        setNotice({ type: "error", text: data.error ?? "Failed to delete banner." });
      }
    } catch {
      setNotice({ type: "error", text: "Network error while deleting banner." });
    } finally {
      busyRef.current = false;
      setBusy(false);
      setDeleteTarget(null);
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
      setNotice({ type: "error", text: "Please fix the banner validation errors below." });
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
        setNotice({ type: "error", text: data.error ?? "Failed to save banner." });
        return;
      }
      setBanners(data.banners);
      const wasEditing = Boolean(editingId);
      resetForm();
      setNotice({ type: "success", text: wasEditing ? "Banner updated." : "New banner added." });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error while saving banner." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const errorEntries = Object.entries(errors);
  const inputClass =
    "w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[#5b2d90]/15";
  const labelClass =
    "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]";

  return (
    <div className="min-w-0 space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Total Banners
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-text)]">{banners.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Active
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-success)]">{activeCount}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 lg:col-span-1">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Inactive
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-text-muted)]">
              {inactiveCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Feedback Banner */}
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

      {/* Filter Bar */}
      <Card className="overflow-visible">
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="relative min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search banners"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search headline, subheadline, or CTA..."
                className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] py-1.5 pl-9 pr-8 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[#5b2d90]/15"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <AdminSelect
              ariaLabel="Filter banners by status"
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as "all" | "active" | "inactive")}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--admin-border)] pt-3 text-xs text-[var(--admin-text-muted)]">
            <span>
              Showing <strong className="text-[var(--admin-text)]">{filteredBanners.length}</strong>{" "}
              of {banners.length} banners · First active banner is live on the homepage
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                }}
                className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-1 text-xs font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Banners List */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[var(--admin-text)]">
          Hero Banners ({filteredBanners.length})
        </h2>

        {filteredBanners.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <p className="text-sm font-semibold text-[var(--admin-text)]">
                No hero banners match your current filters.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--admin-primary-hover)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Filters
                </button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredBanners.map((banner) => {
            const globalIndex = banners.findIndex((b) => b.id === banner.id);
            const isPrimaryLive = banner.id === primaryActiveBannerId;

            return (
              <Card
                key={banner.id}
                className={
                  isPrimaryLive ? "border-[var(--admin-primary)]/40 ring-1 ring-[#5b2d90]/10" : ""
                }
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row">
                      <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)] sm:h-24 sm:w-36">
                        {hasValidImageSrc(banner.desktopImage) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={banner.desktopImage}
                            alt={banner.altText}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-[11px]">
                            <ImageIcon className="h-5 w-5" aria-hidden="true" />
                            <span>Hero Preview</span>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[var(--admin-surface-creme)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                            #{globalIndex + 1}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                              banner.active
                                ? "bg-[var(--admin-success-bg)] text-[var(--admin-success)]"
                                : "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]"
                            }`}
                          >
                            {banner.active ? "Active" : "Inactive"}
                          </span>
                          {isPrimaryLive && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--admin-accent-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--admin-accent-text)]">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              Live on Homepage
                            </span>
                          )}
                        </div>

                        <h3 className="break-words text-base font-bold text-[var(--admin-text)]">
                          {banner.headline}
                        </h3>
                        {banner.subheadline && (
                          <p className="text-xs leading-relaxed text-[var(--admin-text-muted)]">
                            {banner.subheadline}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-[var(--admin-text-muted)]">
                          <span>
                            <strong className="text-[var(--admin-text)]">CTA:</strong>{" "}
                            {banner.ctaText || "—"}{" "}
                            <code className="rounded bg-[var(--admin-surface-creme)] px-1 py-0.5">
                              {banner.ctaLink || "—"}
                            </code>
                          </span>
                          <span className="break-all">
                            <strong className="text-[var(--admin-text)]">Alt:</strong>{" "}
                            {banner.altText}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-[var(--admin-border)] pt-3 lg:w-auto lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0">
                      <button
                        type="button"
                        disabled={busy || globalIndex <= 0}
                        aria-label={`Move ${banner.headline} up`}
                        title="Move up"
                        onClick={() => void moveBanner(banner.id, -1)}
                        className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)] disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sm:hidden">Up</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || globalIndex === banners.length - 1}
                        aria-label={`Move ${banner.headline} down`}
                        title="Move down"
                        onClick={() => void moveBanner(banner.id, 1)}
                        className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)] disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sm:hidden">Down</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => startEdit(banner)}
                        className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white disabled:opacity-40"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void duplicateBanner(banner)}
                        className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)] disabled:opacity-40"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void toggleActive(banner)}
                        className={`inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] px-2.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-40 ${
                          banner.active
                            ? "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]"
                            : "bg-[var(--admin-success-bg)] text-[var(--admin-success)]"
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        {banner.active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Delete ${banner.headline}`}
                        title="Delete banner"
                        onClick={() => setDeleteTarget(banner)}
                        className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-danger)] transition-opacity hover:opacity-85 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add / Edit Banner Form */}
      <form ref={formRef} onSubmit={handleSubmit} noValidate autoComplete="off">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-4">
            <div>
              <CardTitle className="text-base text-[var(--admin-text)]">
                {editingId ? "Edit Hero Banner" : "Add New Hero Banner"}
              </CardTitle>
              <CardDescription className="text-xs text-[var(--admin-text-muted)]">
                {editingId
                  ? "Update banner copy, images, or visibility and save to PostgreSQL."
                  : "Create a promotional slide for the public homepage hero section."}
              </CardDescription>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-1.5 text-xs font-medium text-[var(--admin-text)] hover:border-[var(--admin-primary)]"
              >
                Cancel Edit
              </button>
            )}
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            {errorEntries.length > 0 && (
              <div
                data-testid="validation-errors"
                aria-label="Validation errors"
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] p-4 text-xs text-[var(--admin-danger)]"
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
              <div className="min-w-0">
                <label htmlFor="banner-headline" className={labelClass}>
                  Headline *
                </label>
                <input
                  id="banner-headline"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Banner headline"
                  className={inputClass}
                />
                {errors.headline && (
                  <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                    {errors.headline}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label htmlFor="banner-subheadline" className={labelClass}>
                  Subheadline
                </label>
                <input
                  id="banner-subheadline"
                  type="text"
                  value={subheadline}
                  onChange={(e) => setSubheadline(e.target.value)}
                  placeholder="Supporting banner copy"
                  className={inputClass}
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="banner-cta-text" className={labelClass}>
                  CTA Label
                </label>
                <input
                  id="banner-cta-text"
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="banner-cta-link" className={labelClass}>
                  CTA Link
                </label>
                <input
                  id="banner-cta-link"
                  type="text"
                  value={ctaLink}
                  onChange={(e) => setCtaLink(e.target.value)}
                  className={inputClass}
                />
                {errors.ctaLink && (
                  <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                    {errors.ctaLink}
                  </p>
                )}
              </div>

              <div className="min-w-0 space-y-2">
                <label htmlFor="banner-desktop-image" className={labelClass}>
                  Desktop Image URL *
                </label>
                <input
                  id="banner-desktop-image"
                  type="text"
                  value={desktopImage}
                  onChange={(e) => setDesktopImage(e.target.value)}
                  className={inputClass}
                />
                {errors.desktopImage && (
                  <p className="text-xs font-medium text-[var(--admin-danger)]">
                    {errors.desktopImage}
                  </p>
                )}
                <label
                  htmlFor="banner-desktop-upload"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 px-3 py-1.5 text-xs font-medium text-[var(--admin-primary)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingSlot === "desktop" ? "Uploading..." : "Upload Desktop Image (max 5 MB)"}
                </label>
                <input
                  id="banner-desktop-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  disabled={uploadingSlot !== null}
                  onChange={(e) => void handleImageUpload(e, "desktop")}
                  className="sr-only"
                />
              </div>

              <div className="min-w-0 space-y-2">
                <label htmlFor="banner-mobile-image" className={labelClass}>
                  Mobile Image URL *
                </label>
                <input
                  id="banner-mobile-image"
                  type="text"
                  value={mobileImage}
                  onChange={(e) => setMobileImage(e.target.value)}
                  className={inputClass}
                />
                {errors.mobileImage && (
                  <p className="text-xs font-medium text-[var(--admin-danger)]">
                    {errors.mobileImage}
                  </p>
                )}
                <label
                  htmlFor="banner-mobile-upload"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 px-3 py-1.5 text-xs font-medium text-[var(--admin-primary)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingSlot === "mobile" ? "Uploading..." : "Upload Mobile Image (max 5 MB)"}
                </label>
                <input
                  id="banner-mobile-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  disabled={uploadingSlot !== null}
                  onChange={(e) => void handleImageUpload(e, "mobile")}
                  className="sr-only"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="banner-alt-text" className={labelClass}>
                Image Alt Text * (Mandatory)
              </label>
              <input
                id="banner-alt-text"
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Describe the hero photograph for accessibility & SEO"
                className={inputClass}
              />
              {errors.altText && (
                <p className="mt-1 text-xs font-medium text-[var(--admin-danger)]">
                  {errors.altText}
                </p>
              )}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/50 px-3.5 py-2 text-xs font-medium text-[var(--admin-text)]">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-[var(--admin-primary)]"
              />
              <span>Active on homepage</span>
            </label>

            {/* Live Hero Preview */}
            <div className="rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
                Live Homepage Hero Preview
              </p>
              <div className="grid gap-4 md:grid-cols-2 md:items-center">
                <div className="min-w-0 space-y-2">
                  <p className="break-words text-xl font-bold text-[var(--admin-text)]">
                    {headline || "Banner Headline Preview"}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--admin-text-muted)]">
                    {subheadline || "Supporting banner copy will appear here."}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-1.5 text-xs font-semibold text-white">
                    {ctaText || "Explore Journeys"} →
                  </span>
                </div>
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text-muted)]">
                  {hasValidImageSrc(desktopImage) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={desktopImage}
                      alt={altText || "Banner desktop preview"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="px-3 text-center">
                      {altText || desktopImage || "Hero Image Preview"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 border-t border-[var(--admin-border)] pt-4">
              <button
                type="submit"
                disabled={busy || uploadingSlot !== null}
                className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-5 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {busy ? "Saving..." : editingId ? "Update Banner" : "Add Banner"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={resetForm}
                className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2 text-xs font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-surface-creme)] disabled:opacity-40"
              >
                Reset Form
              </button>
            </div>
          </CardContent>
        </Card>
      </form>

      <ConfirmModal
        open={deleteTarget !== null}
        title="Delete hero banner?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.headline}" from PostgreSQL? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        danger
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDeleteBanner()}
      />
    </div>
  );
}
