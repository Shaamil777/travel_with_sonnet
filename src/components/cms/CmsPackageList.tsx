"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CmsPackageStatus, StoredPackage } from "@/lib/cmsStore";
import { HOME_PAGE_DATA } from "@/data/home";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";

const REGIONS = ["all", "Northeast India", "Kerala", "Other Indian Destinations"] as const;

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
  const [notice, setNotice] = useState<string | null>(null);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (categoryFilter !== "all" && pkg.categorySlug !== categoryFilter) return false;
      if (regionFilter !== "all" && pkg.region !== regionFilter) return false;
      if (statusFilter !== "all" && pkg.status !== statusFilter) return false;
      if (q && !`${pkg.title} ${pkg.destination} ${pkg.category} ${pkg.slug}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [packages, search, categoryFilter, regionFilter, statusFilter]);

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
        setNotice(data.error ?? "Action failed.");
        return;
      }
      setPackages(data.packages);
      setSelectedSlugs([]);
      setNotice(successMsg);
      router.refresh();
    } catch {
      setNotice("Network error while updating packages.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const deleteSingle = async (pkg: StoredPackage) => {
    if (busyRef.current) return;
    if (!window.confirm(`Delete package "${pkg.title}"? This cannot be undone.`)) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/packages/${pkg.slug}`, { method: "DELETE" });
      if (!res.ok) {
        setNotice("Failed to delete package.");
        return;
      }
      setPackages((prev) => prev.filter((p) => p.slug !== pkg.slug));
      setSelectedSlugs((prev) => prev.filter((s) => s !== pkg.slug));
      setNotice(`Deleted "${pkg.title}".`);
      router.refresh();
    } catch {
      setNotice("Network error while deleting package.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Toolbar */}
      <div className="space-y-4 border border-black p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search package title or destination..."
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="all">All Categories</option>
            {HOME_PAGE_DATA.travelExperiences.items.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.title}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            {REGIONS.map((reg) => (
              <option key={reg} value={reg}>
                {reg === "all" ? "All Regions" : reg}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="all">All Statuses</option>
            {CMS_PACKAGE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black pt-3 text-xs">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong>{filtered.length}</strong> of {packages.length} packages ·{" "}
              <strong>{selectedSlugs.length}</strong> selected
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="border border-black px-2 py-1"
            >
              Reset Filters
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch(
                  { action: "setStatus", slugs: selectedSlugs, status: "Published" },
                  `Published ${selectedSlugs.length} package(s).`,
                )
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Publish
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch(
                  { action: "setStatus", slugs: selectedSlugs, status: "Upcoming" },
                  `Marked ${selectedSlugs.length} package(s) Upcoming.`,
                )
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Upcoming
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch(
                  { action: "setStatus", slugs: selectedSlugs, status: "Draft" },
                  `Moved ${selectedSlugs.length} package(s) to Draft.`,
                )
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Unpublish
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch(
                  { action: "setStatus", slugs: selectedSlugs, status: "Archived" },
                  `Archived ${selectedSlugs.length} package(s).`,
                )
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Archive
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() => {
                if (window.confirm(`Delete ${selectedSlugs.length} selected package(s)?`)) {
                  void runBulkPatch(
                    { action: "delete", slugs: selectedSlugs },
                    `Deleted ${selectedSlugs.length} package(s).`,
                  );
                }
              }}
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Delete
            </button>
          </div>
        </div>
      </div>

      {/* Table or Empty State */}
      {filtered.length === 0 ? (
        <div className="border border-black p-8 text-center text-sm">
          <p className="font-bold">No travel packages match your filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 border border-black px-4 py-1.5 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto border border-black">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-black">
                <th className="p-3 font-bold">
                  <input
                    type="checkbox"
                    aria-label="Select all filtered packages"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="p-3 font-bold">Cover</th>
                <th className="p-3 font-bold">Package</th>
                <th className="p-3 font-bold">Category</th>
                <th className="p-3 font-bold">Duration</th>
                <th className="p-3 font-bold">Price</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Featured</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((pkg) => (
                <tr key={pkg.slug} className="border-b border-black last:border-b-0">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${pkg.title}`}
                      checked={selectedSlugs.includes(pkg.slug)}
                      onChange={() => toggleSelect(pkg.slug)}
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex h-12 w-16 items-center justify-center overflow-hidden border border-black text-[10px]">
                      {pkg.featuredImage?.startsWith("/uploads/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={pkg.featuredImage}
                          alt={pkg.featuredImageAlt}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>[IMG]</span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="font-bold">{pkg.title}</p>
                    <p className="text-xs">
                      {pkg.destination} ({pkg.region}) · <code>/{pkg.slug}</code>
                    </p>
                  </td>
                  <td className="p-3 text-xs">
                    {pkg.category}
                    {pkg.isStrangersCamp && <span className="block font-bold">[Strangers Camp]</span>}
                  </td>
                  <td className="p-3 text-xs">{pkg.duration}</td>
                  <td className="p-3 text-xs">{pkg.priceLabel}</td>
                  <td className="p-3 text-xs">
                    <select
                      aria-label={`Status for ${pkg.title}`}
                      disabled={busy}
                      value={pkg.status}
                      onChange={(e) =>
                        void runBulkPatch(
                          {
                            action: "setStatus",
                            slugs: [pkg.slug],
                            status: e.target.value as CmsPackageStatus,
                          },
                          `Updated "${pkg.title}" status to ${e.target.value}.`,
                        )
                      }
                      className="border border-black bg-white px-2 py-1 text-xs text-black"
                    >
                      {CMS_PACKAGE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 text-xs">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void runBulkPatch(
                          { action: "toggleFeatured", slugs: [pkg.slug] },
                          `Toggled featured flag for "${pkg.title}".`,
                        )
                      }
                      className="border border-black px-2 py-1 disabled:opacity-40"
                    >
                      {pkg.isFeatured ? "Yes" : "No"}
                    </button>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Link
                        href={`/cms/packages/${pkg.slug}/edit`}
                        className="border border-black px-2 py-1 font-bold"
                      >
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
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Duplicate
                      </button>
                      {pkg.status !== "Draft" && pkg.status !== "Archived" && (
                        <Link href={`/packages/${pkg.slug}`} className="border border-black px-2 py-1">
                          Live
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void deleteSingle(pkg)}
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
