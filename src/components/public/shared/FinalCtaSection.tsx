import Link from "next/link";
import { SITE_DATA } from "@/data/site";
import type { HomePageContent } from "@/types/cmsPage";

export function FinalCtaSection({
  sectionLabel = SITE_DATA.finalCta.sectionLabel,
  data,
}: {
  sectionLabel?: string;
  data?: HomePageContent["finalCta"];
}) {
  const fallback = SITE_DATA.finalCta;
  const heading = data?.heading || fallback.heading;
  const description = data?.description || fallback.description;
  const primaryLabel = data?.primaryCtaLabel || fallback.primaryCta.label;
  const primaryHref = data?.primaryCtaHref || fallback.primaryCta.href;
  const secondaryLabel = data?.secondaryCtaLabel || fallback.secondaryCta.label;
  const secondaryHref = data?.secondaryCtaHref || fallback.secondaryCta.href;
  const whatsappLabel = data?.whatsappCtaLabel || fallback.whatsappCta.label;
  const whatsappHref = data?.whatsappCtaHref || fallback.whatsappCta.href;

  return (
    <section aria-labelledby="final-cta-heading" className="bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="border border-black p-8 md:p-12">
          <p className="mb-2 text-xs uppercase tracking-wider">{sectionLabel}</p>
          <h2 id="final-cta-heading" className="mb-4 text-3xl font-bold">
            {heading}
          </h2>
          <p className="mb-8 max-w-2xl text-base leading-relaxed">{description}</p>

          <div className="flex flex-wrap gap-4">
            <Link href={primaryHref} className="border border-black px-5 py-3 text-sm font-bold">
              {primaryLabel}
            </Link>
            <Link href={secondaryHref} className="border border-black px-5 py-3 text-sm">
              {secondaryLabel}
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-black px-5 py-3 text-sm"
            >
              {whatsappLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
