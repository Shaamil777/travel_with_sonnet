"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StoredPackage } from "@/lib/cmsStore";
import { HOME_PAGE_DATA } from "@/data/home";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";

export function CmsPackageList({ initialPackages }: { initialPackages: StoredPackage[] }) {
  const router = useRouter();
  const [packages, setPackages] = useState<StoredPackage[]>(initialPackages);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (categoryFilter !== "all" && pkg.categorySlug !== categoryFilter) return false;
      if (statusFilter !== "all" && pkg.status !== statusFilter) return false;
      if (q && !`${pkg.title} ${pkg.destination} ${pkg.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [packages, search, categoryFilter, statusFilter]);

  const toggleSelect = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const runBulkPatch = async (payload: {
    action: "setStatus" | "delete" | "duplicate" | "toggleFeatured";
    slugs: string[];
    status?: string;
  }) => {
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
      setNotice("Packages updated.");
      router.refresh();
    } catch {
      setNotice("Network error while updating packages.");
    } finally {
      setBusy(false);
    }
  };

  const deleteSingle = async (pkg: StoredPackage) => {
    if (!window.confirm(`Delete package "${pkg.title}"? This cannot be undone.`)) return;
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
        <div className="grid gap-4 md:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search package title or destination..."
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <select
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
          <span>
            Showing <strong>{filtered.length}</strong> of {packages.length} packages ·{" "}
            <strong>{selectedSlugs.length}</strong> selected
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch({
                  action: "setStatus",
                  slugs: selectedSlugs,
                  status: "Published",
                })
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Publish
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch({
                  action: "setStatus",
                  slugs: selectedSlugs,
                  status: "Draft",
                })
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Unpublish
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() => {
                if (window.confirm(`Delete ${selectedSlugs.length} selected package(s)?`)) {
                  void runBulkPatch({ action: "delete", slugs: selectedSlugs });
                }
              }}
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Delete
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-black">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-black">
              <th className="p-3 font-bold">Select</th>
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
                  <p className="font-bold">{pkg.title}</p>
                  <p className="text-xs">
                    {pkg.destination} ({pkg.region})
                  </p>
                </td>
                <td className="p-3 text-xs">
                  {pkg.category}
                  {pkg.isStrangersCamp && <span className="block font-bold">[Strangers Camp]</span>}
                </td>
                <td className="p-3 text-xs">{pkg.duration}</td>
                <td className="p-3 text-xs">{pkg.priceLabel}</td>
                <td className="p-3 text-xs">
                  <span className="border border-black px-2 py-0.5">{pkg.status}</span>
                </td>
                <td className="p-3 text-xs">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runBulkPatch({ action: "toggleFeatured", slugs: [pkg.slug] })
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
                        void runBulkPatch({ action: "duplicate", slugs: [pkg.slug] })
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
    </div>
  );
}
