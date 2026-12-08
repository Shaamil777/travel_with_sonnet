import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";

export function TravelExperiencesSection() {
  const { travelExperiences } = HOME_PAGE_DATA;

  return (
    <section
      aria-labelledby="travel-experiences-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{travelExperiences.sectionLabel}</p>
        <h2 id="travel-experiences-heading" className="mb-3 text-3xl font-bold">
          {travelExperiences.heading}
        </h2>
        <p className="mb-8 max-w-3xl text-base">{travelExperiences.description}</p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {travelExperiences.items.map((category) => (
            <article
              key={category.slug}
              className="flex flex-col justify-between border border-black p-6"
            >
              <div>
                <p className="text-xs uppercase">{category.audience}</p>
                <h3 className="mt-1 text-xl font-bold">{category.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{category.description}</p>
              </div>
              <div className="mt-5 pt-2">
                <Link
                  href={`/packages?category=${category.slug}`}
                  className="inline-block border border-black px-3 py-1.5 text-xs font-medium"
                >
                  Explore {category.title}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
