import { HOME_PAGE_DATA } from "@/data/home";

export function WhyTravelWithUsSection() {
  const { whyTravelWithUs } = HOME_PAGE_DATA;

  return (
    <section
      aria-labelledby="why-travel-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{whyTravelWithUs.sectionLabel}</p>
        <h2 id="why-travel-heading" className="mb-8 text-3xl font-bold">
          {whyTravelWithUs.heading}
        </h2>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {whyTravelWithUs.reasons.map((reason) => (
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
