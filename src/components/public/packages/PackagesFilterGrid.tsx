"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PACKAGES_PAGE_DATA } from "@/data/packages";
import { HOME_PAGE_DATA } from "@/data/home";
import type { StoredPackage } from "@/lib/cmsStore";

export function PackagesFilterGrid({ initialPackages }: { initialPackages?: StoredPackage[] }) {
  const { grid } = PACKAGES_PAGE_DATA;
  const packages = initialPackages ?? PACKAGES_PAGE_DATA.packages;
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const selectedCategory = searchParams.get("category") ?? "all";
  const selectedRegion = searchParams.get("region") ?? grid.regions[0];
  const searchQuery = searchParams.get("search") ?? "";
  const strangersOnly = searchParams.get("strangers") === "true";

  const updateUrlParams = (next: {
    category?: string;
    region?: string;
    search?: string;
    strangers?: boolean;
  }) => {
    const params = new URLSearchParams();
    const cat = next.category ?? selectedCategory;
    const reg = next.region ?? selectedRegion;
    const q = next.search ?? searchQuery;
    const str = next.strangers ?? strangersOnly;

    if (cat && cat !== "all") params.set("category", cat);
    if (reg && reg !== grid.regions[0]) params.set("region", reg);
    if (q.trim()) params.set("search", q.trim());
    if (str) params.set("strangers", "true");

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (selectedCategory !== "all" && pkg.categorySlug !== selectedCategory) return false;
      if (selectedRegion !== grid.regions[0] && pkg.region !== selectedRegion) return false;
      if (strangersOnly && !pkg.isStrangersCamp) return false;
      if (q) {
        const haystack = `${pkg.title} ${pkg.destination} ${pkg.region} ${pkg.category} ${pkg.summary}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [packages, grid.regions, searchQuery, selectedCategory, selectedRegion, strangersOnly]);

  const resetFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  return (
    <section
      id="all-packages"
      aria-labelledby="packages-grid-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{grid.sectionLabel}</p>
        <h2 id="packages-grid-heading" className="mb-6 text-3xl font-bold">
          {grid.heading}
        </h2>

        <div className="mb-8 space-y-4 border border-black p-5">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="package-search" className="mb-1 block text-xs font-bold uppercase">
                Search
              </label>
              <input
                id="package-search"
                type="text"
                value={searchQuery}
                onChange={(e) => updateUrlParams({ search: e.target.value })}
                placeholder={grid.searchPlaceholder}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
            </div>

            <div>
              <label htmlFor="package-category" className="mb-1 block text-xs font-bold uppercase">
                Category
              </label>
              <select
                id="package-category"
                value={selectedCategory}
                onChange={(e) => updateUrlParams({ category: e.target.value })}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              >
                <option value="all">All Categories</option>
                {HOME_PAGE_DATA.travelExperiences.items.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="package-region" className="mb-1 block text-xs font-bold uppercase">
                Region
              </label>
              <select
                id="package-region"
                value={selectedRegion}
                onChange={(e) => updateUrlParams({ region: e.target.value })}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              >
                {grid.regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black pt-3 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={strangersOnly}
                onChange={(e) => updateUrlParams({ strangers: e.target.checked })}
              />
              <span>{grid.strangersToggleLabel}</span>
            </label>

            <div className="flex items-center gap-4">
              <span className="text-xs">
                Showing <strong>{filteredPackages.length}</strong> of {packages.length} packages
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="border border-black px-3 py-1 text-xs"
              >
                {grid.resetButtonLabel}
              </button>
            </div>
          </div>
        </div>

        {filteredPackages.length === 0 ? (
          <div className="border border-black p-8 text-center text-sm">
            <p className="mb-3 font-bold">{grid.emptyStateTitle}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="border border-black px-4 py-2 text-xs font-medium"
            >
              {grid.emptyStateButton}
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredPackages.map((pkg) => (
              <article
                key={pkg.slug}
                className="flex flex-col justify-between border border-black p-6"
              >
                <div>
                  <div className="mb-4 flex h-44 items-center justify-center overflow-hidden border border-black text-xs">
                    {"featuredImage" in pkg && pkg.featuredImage?.startsWith("/uploads/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pkg.featuredImage}
                        alt={pkg.featuredImageAlt}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>[Cover Image Placeholder: {pkg.destination}]</span>
                    )}
                  </div>

                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="border border-black px-2 py-0.5">{pkg.category}</span>
                    {pkg.isStrangersCamp && (
                      <span className="border border-black px-2 py-0.5">Strangers Camp</span>
                    )}
                    <span>Status: {pkg.status}</span>
                  </div>

                  <p className="text-xs uppercase">
                    {pkg.destination} ({pkg.region})
                  </p>
                  <h3 className="mt-1 text-xl font-bold">{pkg.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed">{pkg.summary}</p>
                </div>

                <div className="mt-6 space-y-2 border-t border-black pt-4 text-sm">
                  <p>
                    <strong>Duration:</strong> {pkg.duration}
                  </p>
                  {pkg.upcomingDeparture && (
                    <p>
                      <strong>Upcoming Departure:</strong> {pkg.upcomingDeparture}
                    </p>
                  )}
                  <p>
                    <strong>Starting Price:</strong> {pkg.priceLabel}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href={`/packages/${pkg.slug}`}
                      className="border border-black px-4 py-2 text-sm font-bold"
                    >
                      {grid.viewDetailsLabel}
                    </Link>
                    <Link
                      href={`/contact?package=${pkg.slug}`}
                      className="border border-black px-4 py-2 text-sm"
                    >
                      {grid.enquireNowLabel}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
