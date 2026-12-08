import { PACKAGES_PAGE_DATA } from "@/data/packages";

export function PackagesFaqSection() {
  const { faqs } = PACKAGES_PAGE_DATA;

  return (
    <section
      aria-labelledby="packages-faq-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{faqs.sectionLabel}</p>
        <h2 id="packages-faq-heading" className="mb-8 text-3xl font-bold">
          {faqs.heading}
        </h2>

        <div className="space-y-4">
          {faqs.items.map((faq) => (
            <details key={faq.question} open className="border border-black p-5">
              <summary className="cursor-pointer text-base font-bold">{faq.question}</summary>
              <p className="mt-3 text-sm leading-relaxed">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
