"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { CmsPackageStatus, StoredPackage } from "@/lib/cmsStore";
import { HOME_PAGE_DATA } from "@/data/home";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";
import { Card, CardContent } from "@/components/ui/card";
import { AdminSelect, type AdminSelectOption } from "@/components/admin/AdminSelect";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

const REGIONS = ["all", "Northeast India", "Kerala", "Other Indian Destinations"] as const;
const LIVE_STATUSES = new Set<CmsPackageStatus>([
  "Published",
  "Upcoming",
  "Fully booked",
  "Completed",
]);

function getStatusBadgeClass(status: CmsPackageStatus): string {
  switch (status) {
    case "Published":
      return "bg-[var(--admin-success-bg)] text-[var(--admin-success)]";
    case "Upcoming":
      return "bg-[var(--admin-info-bg)] text-[var(--admin-info)]";
    case "Fully booked":
      return "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]";
    case "Completed":
      return "bg-[var(--admin-surface-creme)] text-[var(--admin-text)]";
    case "Draft":
      return "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]";
    case "Archived":
      return "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]";
    default:
      return "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]";
  }
}

export function CmsPackageList({ initialPackages }: { initialPackages: StoredPackage[] }) {
  const router = useRouter();
  const [packages, setPackages] = useState<StoredPackage[]>(initialPackages);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<
    | { mode: "single"; pkg: StoredPackage }
    | { mode: "bulk"; slugs: string[] }
    | null
  >(null);

  useEffect(() => {
    let active = true;
    fetch("/api/packages", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.packages)) {
          setPackages(data.packages);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions: AdminSelectOption[] = useMemo(
    () => [
      { value: "all", label: "All Categories" },
      ...HOME_PAGE_DATA.travelExperiences.items.map((cat) => ({
        value: cat.slug,
        label: cat.title,
      })),
    ],
    [],
  );

  const regionOptions: AdminSelectOption[] = useMemo(
    () =>
      REGIONS.map((reg) => ({
        value: reg,
        label: reg === "all" ? "All Regions" : reg,
      })),
    [],
  );

  const statusFilterOptions: AdminSelectOption[] = useMemo(
    () => [
      { value: "all", label: "All Statuses" },
      ...CMS_PACKAGE_STATUSES.map((st) => ({ value: st, label: st })),
    ],
    [],
  );

  const statusOptions: AdminSelectOption[] = useMemo(
    () => CMS_PACKAGE_STATUSES.map((st) => ({ value: st, label: st })),
    [],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (categoryFilter !== "all" && pkg.categorySlug !== categoryFilter) return false;
      if (regionFilter !== "all" && pkg.region !== regionFilter) return false;
      if (statusFilter !== "all" && pkg.status !== statusFilter) return false;
      if (
        q &&
        !`${pkg.title} ${pkg.destination} ${pkg.category} ${pkg.slug}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [packages, search, categoryFilter, regionFilter, statusFilter]);

  const stats = useMemo(() => {
    const live = packages.filter((p) => LIVE_STATUSES.has(p.status)).length;
    const draft = packages.filter((p) => p.status === "Draft").length;
    const featured = packages.filter((p) => p.isFeatured).length;
    return { total: packages.length, live, draft, featured };
  }, [packages]);

  const hasFilters =
    search.trim() !== "" ||
    categoryFilter !== "all" ||
    regionFilter !== "all" ||
    statusFilter !== "all";

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((pkg) => selectedSlugs.includes(pkg.slug));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedSlugs((prev) => prev.filter((s) => !filtered.some((f) => f.slug === s)));
    } else {
      setSelectedSlugs((prev) => Array.from(new Set([...prev, ...filtered.map((f) => f.slug)])));
    }
  };

  const toggleSelect = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setRegionFilter("all");
    setStatusFilter("all");
  };

  const runBulkPatch = async (
    payload: {
      action: "setStatus" | "delete" | "duplicate" | "toggleFeatured";
      slugs: string[];
      status?: CmsPackageStatus;
    },
    successMsg: string,
  ) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error ?? "Action failed." });
        return;
      }
      setPackages(data.packages);
      setSelectedSlugs([]);
      setNotice({ type: "success", text: successMsg });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error while updating packages." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const patchSinglePackage = async (
    pkg: StoredPackage,
    updates: Partial<{ status: CmsPackageStatus; isFeatured: boolean }>,
    successMsg: string,
  ) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/packages/${pkg.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: data.error ?? "Failed to update package." });
        return;
      }
      setPackages((prev) => prev.map((p) => (p.slug === pkg.slug ? data.package : p)));
      setNotice({ type: "success", text: successMsg });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error while updating package." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!confirmState || busyRef.current) return;

    if (confirmState.mode === "bulk") {
      const slugsToDelete = confirmState.slugs;
      setConfirmState(null);
      await runBulkPatch(
        { action: "delete", slugs: slugsToDelete },
        `Deleted ${slugsToDelete.length} package(s).`,
      );
      return;
    }

    const pkg = confirmState.pkg;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/packages/${pkg.slug}`, { method: "DELETE" });
      if (!res.ok) {
        setNotice({ type: "error", text: "Failed to delete package." });
        return;
      }
      setPackages((prev) => prev.filter((p) => p.slug !== pkg.slug));
      setSelectedSlugs((prev) => prev.filter((s) => s !== pkg.slug));
      setNotice({ type: "success", text: `Deleted "${pkg.title}".` });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error while deleting package." });
    } finally {
      busyRef.current = false;
      setBusy(false);
      setConfirmState(null);
    }
  };

  const hasValidCover = (url?: string) =>
    Boolean(url && (url.startsWith("/uploads/") || url.startsWith("http://") || url.startsWith("https://")));

  return (
    <div className="min-w-0 space-y-5">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Total Packages
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-text)]">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Live on Site
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-success)]">{stats.live}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Drafts
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-warning)]">{stats.draft}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Featured
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--admin-primary)]">{stats.featured}</p>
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

      {/* Search & Filter Card */}
      <Card className="overflow-visible">
        <CardContent className="space-y-4 p-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, destination, slug..."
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
              ariaLabel="Filter by category"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={categoryOptions}
            />

            <AdminSelect
              ariaLabel="Filter by region"
              value={regionFilter}
              onChange={setRegionFilter}
              options={regionOptions}
            />

            <AdminSelect
              ariaLabel="Filter by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusFilterOptions}
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-[var(--admin-border)] pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--admin-text-muted)]">
              <span>
                Showing <strong className="text-[var(--admin-text)]">{filtered.length}</strong> of{" "}
                {packages.length} packages
                {selectedSlugs.length > 0 && (
                  <>
                    {" "}
                    ·{" "}
                    <strong className="text-[var(--admin-primary)]">
                      {selectedSlugs.length} selected
                    </strong>
                  </>
                )}
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-1 text-xs font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>

            {selectedSlugs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runBulkPatch(
                      { action: "setStatus", slugs: selectedSlugs, status: "Published" },
                      `Published ${selectedSlugs.length} package(s).`,
                    )
                  }
                  className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-success-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--admin-success)] transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  Publish
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runBulkPatch(
                      { action: "setStatus", slugs: selectedSlugs, status: "Upcoming" },
                      `Marked ${selectedSlugs.length} package(s) Upcoming.`,
                    )
                  }
                  className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-info-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--admin-info)] transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  Upcoming
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runBulkPatch(
                      { action: "setStatus", slugs: selectedSlugs, status: "Draft" },
                      `Moved ${selectedSlugs.length} package(s) to Draft.`,
                    )
                  }
                  className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-warning-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--admin-warning)] transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  Move to Draft
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runBulkPatch(
                      { action: "setStatus", slugs: selectedSlugs, status: "Archived" },
                      `Archived ${selectedSlugs.length} package(s).`,
                    )
                  }
                  className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-1 text-xs font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-border)]/40 disabled:opacity-40"
                >
                  Archive
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmState({ mode: "bulk", slugs: selectedSlugs })}
                  className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--admin-danger)] transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  Delete ({selectedSlugs.length})
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--admin-text)]">
              No travel packages match your filters.
            </p>
            <p className="mt-1 text-xs text-[var(--admin-text-muted)]">
              Try clearing your search or selecting a different category or status.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--admin-primary-hover)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Filters
            </button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden overflow-visible lg:block">
            <div className="overflow-visible">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                    <th className="w-10 p-3.5">
                      <input
                        type="checkbox"
                        aria-label="Select all filtered packages"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 accent-[var(--admin-primary)]"
                      />
                    </th>
                    <th className="p-3.5">Package</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Duration &amp; Price</th>
                    <th className="w-40 p-3.5">Status</th>
                    <th className="w-24 p-3.5 text-center">Featured</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filtered.map((pkg) => (
                    <tr
                      key={pkg.slug}
                      className="transition-colors hover:bg-[var(--admin-bg)]"
                    >
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${pkg.title}`}
                          checked={selectedSlugs.includes(pkg.slug)}
                          onChange={() => toggleSelect(pkg.slug)}
                          className="h-4 w-4 accent-[var(--admin-primary)]"
                        />
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]">
                            {hasValidCover(pkg.featuredImage) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={pkg.featuredImage}
                                alt={pkg.featuredImageAlt}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="h-4 w-4" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/cms/packages/${pkg.slug}/edit`}
                              className="block truncate font-semibold text-[var(--admin-text)] hover:text-[var(--admin-primary)]"
                            >
                              {pkg.title}
                            </Link>
                            <p className="mt-0.5 truncate text-xs text-[var(--admin-text-muted)]">
                              {pkg.destination} · {pkg.region}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 text-xs text-[var(--admin-text)]">
                        <p>{pkg.category}</p>
                        {pkg.isStrangersCamp && (
                          <span className="mt-1 inline-block rounded-full bg-[var(--admin-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-accent-text)]">
                            Strangers Camp
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-xs">
                        <p className="font-medium text-[var(--admin-text)]">{pkg.duration}</p>
                        <p className="mt-0.5 text-[var(--admin-text-muted)]">{pkg.priceLabel}</p>
                      </td>
                      <td className="p-3.5">
                        <AdminSelect
                          compact
                          ariaLabel={`Status for ${pkg.title}`}
                          disabled={busy}
                          value={pkg.status}
                          options={statusOptions}
                          onChange={(nextStatus) =>
                            void patchSinglePackage(
                              pkg,
                              { status: nextStatus as CmsPackageStatus },
                              `Updated "${pkg.title}" status to ${nextStatus}.`,
                            )
                          }
                        />
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={
                            pkg.isFeatured
                              ? `Remove ${pkg.title} from featured`
                              : `Mark ${pkg.title} as featured`
                          }
                          aria-pressed={pkg.isFeatured}
                          onClick={() =>
                            void patchSinglePackage(
                              pkg,
                              { isFeatured: !pkg.isFeatured },
                              pkg.isFeatured
                                ? `Removed "${pkg.title}" from Featured.`
                                : `Marked "${pkg.title}" as Featured.`,
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                            pkg.isFeatured
                              ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]"
                              : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
                          }`}
                        >
                          <Star
                            className={`h-3 w-3 ${pkg.isFeatured ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                          {pkg.isFeatured ? "Yes" : "No"}
                        </button>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/cms/packages/${pkg.slug}/edit`}
                            className="inline-flex items-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            title="Duplicate as Draft"
                            aria-label={`Duplicate ${pkg.title}`}
                            onClick={() =>
                              void runBulkPatch(
                                { action: "duplicate", slugs: [pkg.slug] },
                                `Duplicated "${pkg.title}" as Draft.`,
                              )
                            }
                            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)] disabled:opacity-40"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          {pkg.status !== "Draft" && pkg.status !== "Archived" && (
                            <Link
                              href={`/packages/${pkg.slug}`}
                              title="View live package"
                              aria-label={`View live ${pkg.title}`}
                              className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-primary)] hover:text-[var(--admin-primary)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            title="Delete package"
                            aria-label={`Delete ${pkg.title}`}
                            onClick={() => setConfirmState({ mode: "single", pkg })}
                            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 text-[var(--admin-danger)] transition-colors hover:border-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)] disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile / Tablet Stacked Cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((pkg) => (
              <Card key={pkg.slug} className="overflow-visible">
                <CardContent className="min-w-0 space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${pkg.title}`}
                      checked={selectedSlugs.includes(pkg.slug)}
                      onChange={() => toggleSelect(pkg.slug)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--admin-primary)]"
                    />
                    <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]">
                      {hasValidCover(pkg.featuredImage) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={pkg.featuredImage}
                          alt={pkg.featuredImageAlt}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(pkg.status)}`}
                        >
                          {pkg.status}
                        </span>
                        {pkg.isStrangersCamp && (
                          <span className="rounded-full bg-[var(--admin-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-accent-text)]">
                            Strangers Camp
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/cms/packages/${pkg.slug}/edit`}
                        className="mt-1 block break-words text-sm font-bold text-[var(--admin-text)] hover:text-[var(--admin-primary)]"
                      >
                        {pkg.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[var(--admin-text-muted)]">
                        {pkg.destination} · {pkg.region}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-[var(--admin-radius-sm)] bg-[var(--admin-surface-creme)]/60 p-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[var(--admin-text-muted)]">
                        Category
                      </p>
                      <p className="truncate font-medium text-[var(--admin-text)]">{pkg.category}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[var(--admin-text-muted)]">
                        Duration / Price
                      </p>
                      <p className="truncate font-medium text-[var(--admin-text)]">
                        {pkg.duration} · {pkg.priceLabel}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <AdminSelect
                      compact
                      ariaLabel={`Status for ${pkg.title}`}
                      disabled={busy}
                      value={pkg.status}
                      options={statusOptions}
                      onChange={(nextStatus) =>
                        void patchSinglePackage(
                          pkg,
                          { status: nextStatus as CmsPackageStatus },
                          `Updated "${pkg.title}" status to ${nextStatus}.`,
                        )
                      }
                    />
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={pkg.isFeatured}
                      onClick={() =>
                        void patchSinglePackage(
                          pkg,
                          { isFeatured: !pkg.isFeatured },
                          pkg.isFeatured
                            ? `Removed "${pkg.title}" from Featured.`
                            : `Marked "${pkg.title}" as Featured.`,
                        )
                      }
                      className={`inline-flex items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-40 ${
                        pkg.isFeatured
                          ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]"
                          : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)]"
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${pkg.isFeatured ? "fill-current" : ""}`}
                        aria-hidden="true"
                      />
                      {pkg.isFeatured ? "Featured" : "Feature"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[var(--admin-border)] pt-3">
                    <Link
                      href={`/cms/packages/${pkg.slug}/edit`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--admin-primary-hover)]"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void runBulkPatch(
                          { action: "duplicate", slugs: [pkg.slug] },
                          `Duplicated "${pkg.title}" as Draft.`,
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-xs font-medium text-[var(--admin-text)] disabled:opacity-40"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      Duplicate
                    </button>
                    {pkg.status !== "Draft" && pkg.status !== "Archived" && (
                      <Link
                        href={`/packages/${pkg.slug}`}
                        className="inline-flex items-center justify-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-xs font-medium text-[var(--admin-primary)]"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        Live
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmState({ mode: "single", pkg })}
                      aria-label={`Delete ${pkg.title}`}
                      className="inline-flex items-center justify-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--admin-danger)] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={confirmState !== null}
        title={
          confirmState?.mode === "bulk"
            ? `Delete ${confirmState.slugs.length} packages?`
            : "Delete travel package?"
        }
        message={
          confirmState?.mode === "bulk"
            ? `This will permanently delete ${confirmState.slugs.length} selected package(s) from PostgreSQL. This action cannot be undone.`
            : confirmState
              ? `Permanently delete "${confirmState.pkg.title}" from PostgreSQL? This action cannot be undone.`
              : ""
        }
        confirmLabel="Delete"
        danger
        busy={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
