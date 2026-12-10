import Link from "next/link";
import { PACKAGES_PAGE_DATA } from "@/data/packages";
import { SITE_DATA } from "@/data/site";

export function CustomisedTripEnquirySection() {
  const { customisedEnquiry } = PACKAGES_PAGE_DATA;

  return (
    <section
      aria-labelledby="customised-trip-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="border border-black p-8">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {customisedEnquiry.sectionLabel}
          </p>
          <h2 id="customised-trip-heading" className="mb-4 text-3xl font-bold">
            {customisedEnquiry.heading}
          </h2>
          <p className="mb-6 max-w-3xl text-base leading-relaxed">
            {customisedEnquiry.description}
          </p>

          <ul className="mb-8 list-disc space-y-2 pl-5 text-sm">
            {customisedEnquiry.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-4">
            <Link
              href={customisedEnquiry.primaryCta.href}
              className="border border-black px-5 py-3 text-sm font-bold"
            >
              {customisedEnquiry.primaryCta.label}
            </Link>
            <a
              href={SITE_DATA.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-black px-5 py-3 text-sm"
            >
              {customisedEnquiry.whatsappLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
