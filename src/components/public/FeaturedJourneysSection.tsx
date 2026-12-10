import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import type { StoredPackage } from "@/lib/cmsStore";

export function FeaturedJourneysSection({ packages }: { packages?: StoredPackage[] }) {
  const { featuredJourneys } = HOME_PAGE_DATA;
  const items = packages
    ? packages.filter((p) => p.isFeatured).slice(0, 4)
    : featuredJourneys.items;

  return (
    <section
      aria-labelledby="featured-journeys-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs uppercase tracking-wider">{featuredJourneys.sectionLabel}</p>
            <h2 id="featured-journeys-heading" className="text-3xl font-bold">
              {featuredJourneys.heading}
            </h2>
          </div>
          <Link
            href={featuredJourneys.cta.href}
            className="border border-black px-4 py-2 text-sm font-medium"
          >
            {featuredJourneys.cta.label}
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {items.map((pkg) => (
            <article key={pkg.slug} className="flex flex-col justify-between border border-black p-6">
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
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="border border-black px-2 py-0.5">{pkg.category}</span>
                  <span>Status: {pkg.status}</span>
                </div>
                <p className="text-xs uppercase">{pkg.destination}</p>
                <h3 className="mt-1 text-xl font-bold">{pkg.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{pkg.summary}</p>
              </div>

              <div className="mt-6 space-y-2 border-t border-black pt-4 text-sm">
                <p>
                  <strong>Duration:</strong> {pkg.duration}
                </p>
                {pkg.upcomingDeparture && (
                  <p>
                    <strong>Departure:</strong> {pkg.upcomingDeparture}
                  </p>
                )}
                <p>
                  <strong>Price:</strong> {pkg.priceLabel}
                </p>
                <div className="pt-2">
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="inline-block border border-black px-4 py-2 text-sm font-medium"
                  >
                    {featuredJourneys.cardCtaLabel}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
