import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import type { CmsBannerItem } from "@/data/cms";
import type { HomePageContent } from "@/types/cmsPage";

interface HeroSectionProps {
  banner?: CmsBannerItem | null;
  cmsHero?: HomePageContent["hero"];
}

export function HeroSection({ banner, cmsHero }: HeroSectionProps) {
  const { hero } = HOME_PAGE_DATA;
  const eyebrow = cmsHero?.eyebrow || hero.eyebrow;
  const headline = banner?.headline || cmsHero?.headline || hero.headline;
  const supportingCopy = banner?.subheadline || cmsHero?.supportingCopy || hero.supportingCopy;
  const primaryLabel = banner?.ctaText || cmsHero?.primaryCtaLabel || hero.primaryCta.label;
  const primaryHref = banner?.ctaLink || cmsHero?.primaryCtaHref || hero.primaryCta.href;
  const secondaryLabel = cmsHero?.secondaryCtaLabel || hero.secondaryCta.label;
  const secondaryHref = cmsHero?.secondaryCtaHref || hero.secondaryCta.href;
  const mediaAlt = banner?.altText || hero.mediaPlaceholder;

  return (
    <section aria-labelledby="hero-heading" className="border-b border-black bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{hero.sectionLabel}</p>
        <p className="mb-4 text-sm font-medium">{eyebrow}</p>

        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <div className="space-y-5">
            <h1 id="hero-heading" className="text-4xl font-bold leading-tight">
              {headline}
            </h1>
            <p className="text-base leading-relaxed">{supportingCopy}</p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href={primaryHref}
                className="border border-black bg-white px-5 py-3 text-sm font-bold text-black"
              >
                {primaryLabel}
              </Link>
              <Link
                href={secondaryHref}
                className="border border-black bg-white px-5 py-3 text-sm text-black"
              >
                {secondaryLabel}
              </Link>
            </div>
          </div>

          <div className="flex min-h-72 items-center justify-center overflow-hidden border border-black p-6 text-center text-sm">
            {banner?.desktopImage?.startsWith("/uploads/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={banner.desktopImage}
                alt={mediaAlt}
                className="max-h-72 w-full object-cover"
              />
            ) : (
              <span>[{mediaAlt}]</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
