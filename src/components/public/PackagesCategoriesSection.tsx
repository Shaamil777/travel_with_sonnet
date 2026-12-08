import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import { PACKAGES_PAGE_DATA } from "@/data/packages";

export function PackagesCategoriesSection() {
  const { categories } = PACKAGES_PAGE_DATA;

  return (
    <section
      aria-labelledby="packages-categories-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{categories.sectionLabel}</p>
        <h2 id="packages-categories-heading" className="mb-3 text-3xl font-bold">
          {categories.heading}
        </h2>
        <p className="mb-8 max-w-3xl text-sm">{categories.description}</p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_PAGE_DATA.travelExperiences.items.map((cat) => (
            <article key={cat.slug} className="border border-black p-5">
              <p className="text-xs uppercase">{cat.audience}</p>
              <h3 className="mt-1 text-lg font-bold">{cat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed">{cat.description}</p>
              <p className="mt-3 text-xs">
                Slug: <code>{cat.slug}</code>
              </p>
              <Link
                href={`/packages?category=${cat.slug}#all-packages`}
                className="mt-3 inline-block border border-black px-3 py-1 text-xs font-medium"
              >
                {categories.filterButtonLabel}
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-6 border border-black p-5 text-sm">
          <p className="font-bold">{categories.strangersNoteHeading}</p>
          <p className="mt-1">{categories.strangersNoteBody}</p>
          <Link
            href="/packages?strangers=true#all-packages"
            className="mt-3 inline-block border border-black px-3 py-1 text-xs font-medium"
          >
            View Strangers Camps
          </Link>
        </div>
      </div>
    </section>
  );
}
