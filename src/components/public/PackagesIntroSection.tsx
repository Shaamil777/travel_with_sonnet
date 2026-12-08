import Link from "next/link";
import { PACKAGES_PAGE_DATA } from "@/data/packages";

export function PackagesIntroSection() {
  const { intro } = PACKAGES_PAGE_DATA;

  return (
    <section
      aria-labelledby="packages-intro-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{intro.sectionLabel}</p>
        <h1 id="packages-intro-heading" className="mb-4 max-w-3xl text-4xl font-bold">
          {intro.heading}
        </h1>
        <p className="mb-6 max-w-3xl text-base leading-relaxed">{intro.description}</p>
        <div className="flex flex-wrap gap-4">
          <a href={intro.primaryCta.href} className="border border-black px-5 py-2.5 text-sm font-bold">
            {intro.primaryCta.label}
          </a>
          <Link href={intro.secondaryCta.href} className="border border-black px-5 py-2.5 text-sm">
            {intro.secondaryCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
