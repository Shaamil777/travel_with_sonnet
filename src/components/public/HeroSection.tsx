import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";

export function HeroSection() {
  const { hero } = HOME_PAGE_DATA;

  return (
    <section aria-labelledby="hero-heading" className="border-b border-black bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{hero.sectionLabel}</p>
        <p className="mb-4 text-sm font-medium">{hero.eyebrow}</p>

        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <div className="space-y-5">
            <h1 id="hero-heading" className="text-4xl font-bold leading-tight">
              {hero.headline}
            </h1>
            <p className="text-base leading-relaxed">{hero.supportingCopy}</p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href={hero.primaryCta.href}
                className="border border-black bg-white px-5 py-3 text-sm font-bold text-black"
              >
                {hero.primaryCta.label}
              </Link>
              <Link
                href={hero.secondaryCta.href}
                className="border border-black bg-white px-5 py-3 text-sm text-black"
              >
                {hero.secondaryCta.label}
              </Link>
            </div>
          </div>

          <div className="flex min-h-72 items-center justify-center border border-black p-6 text-center text-sm">
            [{hero.mediaPlaceholder}]
          </div>
        </div>
      </div>
    </section>
  );
}
