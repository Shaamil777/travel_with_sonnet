import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import type { HomePageContent } from "@/types/cmsPage";

export function StrangersCampsSection({ data }: { data?: HomePageContent["strangersCamps"] }) {
  const fallback = HOME_PAGE_DATA.strangersCamps;
  const heading = data?.heading || fallback.heading;
  const description = data?.description || fallback.description;
  const highlightsHeading = data?.highlightsHeading || fallback.highlightsHeading;
  const highlights = data?.highlights ?? fallback.highlights;
  const stepsHeading = data?.stepsHeading || fallback.stepsHeading;
  const steps = data?.steps ?? fallback.steps;
  const primaryLabel = data?.primaryCtaLabel || fallback.primaryCta.label;
  const primaryHref = data?.primaryCtaHref || fallback.primaryCta.href;
  const secondaryLabel = data?.secondaryCtaLabel || fallback.secondaryCta.label;
  const secondaryHref = data?.secondaryCtaHref || fallback.secondaryCta.href;

  return (
    <section
      aria-labelledby="strangers-camps-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{fallback.sectionLabel}</p>
        <h2 id="strangers-camps-heading" className="mb-4 max-w-3xl text-3xl font-bold">
          {heading}
        </h2>
        <p className="mb-8 max-w-3xl text-base leading-relaxed">{description}</p>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="border border-black p-6">
            <h3 className="mb-3 text-lg font-bold">{highlightsHeading}</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="border border-black p-6">
            <h3 className="mb-3 text-lg font-bold">{stepsHeading}</h3>
            <ol className="space-y-3 text-sm">
              {steps.map((s) => (
                <li key={s.step} className="border-b border-black pb-2 last:border-b-0 last:pb-0">
                  <strong>
                    Step {s.step}: {s.title}
                  </strong>
                  <p>{s.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link href={primaryHref} className="border border-black px-5 py-2.5 text-sm font-medium">
            {primaryLabel}
          </Link>
          <Link href={secondaryHref} className="border border-black px-5 py-2.5 text-sm">
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
