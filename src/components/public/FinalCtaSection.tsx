import Link from "next/link";
import { SITE_DATA } from "@/data/site";

export function FinalCtaSection({
  sectionLabel = SITE_DATA.finalCta.sectionLabel,
}: {
  sectionLabel?: string;
}) {
  const { finalCta } = SITE_DATA;

  return (
    <section aria-labelledby="final-cta-heading" className="bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="border border-black p-8 md:p-12">
          <p className="mb-2 text-xs uppercase tracking-wider">{sectionLabel}</p>
          <h2 id="final-cta-heading" className="mb-4 text-3xl font-bold">
            {finalCta.heading}
          </h2>
          <p className="mb-8 max-w-2xl text-base leading-relaxed">{finalCta.description}</p>

          <div className="flex flex-wrap gap-4">
            <Link
              href={finalCta.primaryCta.href}
              className="border border-black px-5 py-3 text-sm font-bold"
            >
              {finalCta.primaryCta.label}
            </Link>
            <Link
              href={finalCta.secondaryCta.href}
              className="border border-black px-5 py-3 text-sm"
            >
              {finalCta.secondaryCta.label}
            </Link>
            <a
              href={finalCta.whatsappCta.href}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-black px-5 py-3 text-sm"
            >
              {finalCta.whatsappCta.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
