import { HOME_PAGE_DATA } from "@/data/home";
import { SITE_DATA } from "@/data/site";
import type { HomePageContent } from "@/types/cmsPage";

export function TestimonialsSection({ data }: { data?: HomePageContent["testimonials"] }) {
  const fallback = HOME_PAGE_DATA.testimonials;
  const heading = data?.heading || fallback.heading;
  const items = data?.items ?? SITE_DATA.testimonials;

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{fallback.sectionLabel}</p>
        <h2 id="testimonials-heading" className="mb-8 text-3xl font-bold">
          {heading}
        </h2>

        <div className="grid gap-6 md:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="flex flex-col justify-between border border-black p-6">
              <p className="text-sm leading-relaxed">&ldquo;{item.review}&rdquo;</p>
              <div className="mt-6 border-t border-black pt-4 text-xs">
                <p className="font-bold">{item.customerName}</p>
                <p>Trip: {item.tripReference}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
