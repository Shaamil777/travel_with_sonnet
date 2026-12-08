import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import { PACKAGES_PAGE_DATA } from "@/data/packages";

export function PackagesDestinationsSection() {
  const { destinations } = PACKAGES_PAGE_DATA;

  return (
    <section
      aria-labelledby="packages-destinations-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{destinations.sectionLabel}</p>
        <h2 id="packages-destinations-heading" className="mb-3 text-3xl font-bold">
          {destinations.heading}
        </h2>
        <p className="mb-8 max-w-3xl text-sm">{destinations.description}</p>

        <div className="grid gap-6 md:grid-cols-3">
          {HOME_PAGE_DATA.destinations.groups.map((group) => (
            <article key={group.region} className="border border-black p-5">
              <h3 className="text-lg font-bold">
                <Link
                  href={`/packages?region=${encodeURIComponent(group.region)}#all-packages`}
                  className="hover:underline"
                >
                  {group.region}
                </Link>
              </h3>
              <p className="mt-1 text-sm">{group.description}</p>
              <ul className="mt-4 space-y-2 border-t border-black pt-3 text-sm">
                {group.places.map((place) => (
                  <li key={place.name}>
                    <Link
                      href={`/packages?search=${encodeURIComponent(place.name.split(" ")[0])}#all-packages`}
                      className="font-bold hover:underline"
                    >
                      {place.name}
                    </Link>{" "}
                    — {place.highlight}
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
