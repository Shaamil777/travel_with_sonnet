import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import type { HomePageContent } from "@/types/cmsPage";

export function DestinationsSection({ data }: { data?: HomePageContent["destinations"] }) {
  const fallback = HOME_PAGE_DATA.destinations;
  const heading = data?.heading || fallback.heading;
  const ctaLabel = data?.ctaLabel || fallback.cta.label;
  const ctaHref = data?.ctaHref || fallback.cta.href;
  const groups = data?.groups ?? fallback.groups;

  return (
    <section
      aria-labelledby="destinations-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs uppercase tracking-wider">{fallback.sectionLabel}</p>
            <h2 id="destinations-heading" className="text-3xl font-bold">
              {heading}
            </h2>
          </div>
          <Link href={ctaHref} className="border border-black px-4 py-2 text-sm font-medium">
            {ctaLabel}
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {groups.map((group) => (
            <article key={group.region} className="border border-black p-6">
              <h3 className="text-xl font-bold">
                <Link
                  href={`/packages?region=${encodeURIComponent(group.region)}#all-packages`}
                  className="hover:underline"
                >
                  {group.region}
                </Link>
              </h3>
              <p className="mt-2 text-sm">{group.description}</p>
              <ul className="mt-5 space-y-3 border-t border-black pt-4 text-sm">
                {group.places.map((place) => (
                  <li key={place.name}>
                    <Link
                      href={`/packages?search=${encodeURIComponent(place.name.split(" ")[0])}#all-packages`}
                      className="font-bold hover:underline"
                    >
                      {place.name}
                    </Link>
                    <p className="text-xs">{place.highlight}</p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
