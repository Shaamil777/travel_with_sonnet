import Link from "next/link";
import { PACKAGES_PAGE_DATA } from "@/data/packages";
import type { StoredPackage } from "@/lib/cmsStore";

export function PackagesFeaturedSection({ packages }: { packages?: StoredPackage[] }) {
  const { featured } = PACKAGES_PAGE_DATA;
  const source = packages ?? PACKAGES_PAGE_DATA.packages;
  const upcoming = source.filter((p) => p.status === "Upcoming" || p.isFeatured).slice(0, 3);

  return (
    <section
      aria-labelledby="packages-featured-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{featured.sectionLabel}</p>
        <h2 id="packages-featured-heading" className="mb-8 text-3xl font-bold">
          {featured.heading}
        </h2>

        <div className="grid gap-6 md:grid-cols-3">
          {upcoming.map((pkg) => (
            <article
              key={pkg.slug}
              className="flex flex-col justify-between border border-black p-5"
            >
              <div>
                <div className="mb-3 flex h-36 items-center justify-center overflow-hidden border border-black text-xs">
                  {"featuredImage" in pkg && pkg.featuredImage?.startsWith("/uploads/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pkg.featuredImage}
                      alt={pkg.featuredImageAlt}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>[Cover Image: {pkg.destination}]</span>
                  )}
                </div>
                <p className="text-xs uppercase">
                  {pkg.category} · {pkg.status}
                </p>
                <h3 className="mt-1 text-lg font-bold">{pkg.title}</h3>
                <p className="mt-1 text-xs">
                  {pkg.destination} · {pkg.duration}
                </p>
                {pkg.upcomingDeparture && (
                  <p className="mt-2 text-xs">
                    <strong>Departure:</strong> {pkg.upcomingDeparture}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black pt-3 text-xs">
                <span>{pkg.priceLabel}</span>
                <Link
                  href={`/packages/${pkg.slug}`}
                  className="border border-black px-3 py-1.5 font-medium"
                >
                  {featured.cardCtaLabel}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
