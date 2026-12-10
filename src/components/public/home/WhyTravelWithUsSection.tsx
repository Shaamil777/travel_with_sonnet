import { HOME_PAGE_DATA } from "@/data/home";
import type { HomePageContent } from "@/types/cmsPage";

export function WhyTravelWithUsSection({ data }: { data?: HomePageContent["whyTravelWithUs"] }) {
  const fallback = HOME_PAGE_DATA.whyTravelWithUs;
  const heading = data?.heading || fallback.heading;
  const reasons = data?.reasons ?? fallback.reasons;

  return (
    <section
      aria-labelledby="why-travel-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{fallback.sectionLabel}</p>
        <h2 id="why-travel-heading" className="mb-8 text-3xl font-bold">
          {heading}
        </h2>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((reason) => (
            <article key={reason.title} className="border border-black p-5">
              <h3 className="mb-2 text-base font-bold">{reason.title}</h3>
              <p className="text-sm leading-relaxed">{reason.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
