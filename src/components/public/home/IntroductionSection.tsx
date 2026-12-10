import { HOME_PAGE_DATA } from "@/data/home";
import type { HomePageContent } from "@/types/cmsPage";

export function IntroductionSection({ data }: { data?: HomePageContent["introduction"] }) {
  const fallback = HOME_PAGE_DATA.introduction;
  const heading = data?.heading || fallback.heading;
  const paragraphs = data?.paragraphs ?? fallback.paragraphs;
  const pillars = data?.pillars ?? fallback.pillars;

  return (
    <section
      aria-labelledby="introduction-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{fallback.sectionLabel}</p>
        <h2 id="introduction-heading" className="mb-4 max-w-3xl text-3xl font-bold">
          {heading}
        </h2>

        <div className="mb-10 max-w-3xl space-y-3 text-base leading-relaxed">
          {paragraphs.map((text, index) => (
            <p key={index}>{text}</p>
          ))}
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="border border-black p-5">
              <h3 className="mb-2 text-base font-bold">{pillar.title}</h3>
              <p className="text-sm leading-relaxed">{pillar.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
