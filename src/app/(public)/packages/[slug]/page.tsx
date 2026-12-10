import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PACKAGE_DETAILS_PAGE_COPY } from "@/data/package-details";
import { SITE_DATA } from "@/data/site";
import { getPublicPackageBySlug, getPublicPackages } from "@/lib/cmsStore";
import { PackageEnquiryForm } from "@/components/public/shared/PackageEnquiryForm";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPublicPackageBySlug(slug);

  if (!pkg) {
    return { title: PACKAGE_DETAILS_PAGE_COPY.notFoundTitle };
  }

  return {
    title: pkg.seo.metaTitle || `${pkg.title} | ${SITE_DATA.brandName}`,
    description: pkg.seo.metaDescription || pkg.summary,
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [pkg, allPackages] = await Promise.all([
    getPublicPackageBySlug(slug),
    getPublicPackages(),
  ]);

  if (!pkg) {
    notFound();
  }

  const { sections } = PACKAGE_DETAILS_PAGE_COPY;
  const currentIndex = allPackages.findIndex((item) => item.slug === pkg.slug);
  const prevPkg = currentIndex > 0 ? allPackages[currentIndex - 1] : null;
  const nextPkg =
    currentIndex >= 0 && currentIndex < allPackages.length - 1
      ? allPackages[currentIndex + 1]
      : null;
  const whatsappPkgHref = `${SITE_DATA.whatsappHref}?text=${encodeURIComponent(
    `Hi Sonnet, I'm interested in ${pkg.title} (${pkg.destination}).`,
  )}`;

  return (
    <div className="bg-white text-black">
      {/* 01 / Hero */}
      <section aria-labelledby="pkg-hero-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="mb-3 text-xs">
            <Link href="/" className="underline">
              Home
            </Link>{" "}
            /{" "}
            <Link href="/packages" className="underline">
              Packages
            </Link>{" "}
            / <span>{pkg.title}</span>
          </p>
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.hero.label}</p>

          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="border border-black px-2 py-0.5">{pkg.category}</span>
                <span className="border border-black px-2 py-0.5">Status: {pkg.status}</span>
                <span className="border border-black px-2 py-0.5">{pkg.destination}</span>
              </div>
              <h1 id="pkg-hero-heading" className="text-4xl font-bold leading-tight">
                {pkg.title}
              </h1>
              <p className="text-base leading-relaxed">{pkg.summary}</p>
              <div className="flex flex-wrap gap-4 pt-2">
                <a href="#package-enquiry" className="border border-black px-5 py-3 text-sm font-bold">
                  {sections.hero.primaryCta}
                </a>
                <a
                  href={whatsappPkgHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-black px-5 py-3 text-sm"
                >
                  {sections.hero.whatsappCta}
                </a>
              </div>
            </div>

            <div className="flex min-h-72 items-center justify-center overflow-hidden border border-black p-6 text-center text-sm">
              {pkg.featuredImage?.startsWith("/uploads/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pkg.featuredImage}
                  alt={pkg.featuredImageAlt}
                  className="max-h-72 w-full object-cover"
                />
              ) : (
                <span>[Destination Hero Imagery Placeholder: {pkg.destination}]</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 02 / Overview */}
      <section aria-labelledby="pkg-overview-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.overview.label}</p>
          <h2 id="pkg-overview-heading" className="mb-4 text-2xl font-bold">
            {sections.overview.heading}
          </h2>
          <div className="max-w-3xl space-y-3 text-sm leading-relaxed">
            {pkg.overview.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>
        </div>
      </section>

      {/* 03 / Trip Information */}
      <section aria-labelledby="pkg-info-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.tripInfo.label}</p>
          <h2 id="pkg-info-heading" className="mb-6 text-2xl font-bold">
            {sections.tripInfo.heading}
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-black p-4">
              <dt className="text-xs uppercase">Duration</dt>
              <dd className="mt-1 text-base font-bold">{pkg.duration}</dd>
            </div>
            <div className="border border-black p-4">
              <dt className="text-xs uppercase">Group Type</dt>
              <dd className="mt-1 text-base font-bold">{pkg.groupType}</dd>
            </div>
            <div className="border border-black p-4">
              <dt className="text-xs uppercase">Departure Details</dt>
              <dd className="mt-1 text-base font-bold">
                {pkg.upcomingDeparture ?? sections.tripInfo.fallbackDeparture}
              </dd>
            </div>
            <div className="border border-black p-4">
              <dt className="text-xs uppercase">Pricing</dt>
              <dd className="mt-1 text-base font-bold">{pkg.priceLabel}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 04 / Itinerary */}
      <section aria-labelledby="pkg-itinerary-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.itinerary.label}</p>
          <h2 id="pkg-itinerary-heading" className="mb-6 text-2xl font-bold">
            {sections.itinerary.heading}
          </h2>
          <ol className="space-y-4">
            {pkg.itinerary.map((item) => (
              <li key={item.day} className="border border-black p-5">
                <p className="text-xs uppercase">Day {item.day}</p>
                <h3 className="mt-1 text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{item.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 05 / Gallery */}
      <section aria-labelledby="pkg-gallery-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.gallery.label}</p>
          <h2 id="pkg-gallery-heading" className="mb-6 text-2xl font-bold">
            {sections.gallery.heading}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pkg.gallery.map((photo) => (
              <figure key={photo.id} className="border border-black p-3">
                <div className="flex h-40 items-center justify-center overflow-hidden border border-black text-center text-xs">
                  {photo.url?.startsWith("/uploads/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>[Photo Placeholder]</span>
                  )}
                </div>
                <figcaption className="mt-2 text-xs">{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 06 / Inclusions & 07 / Exclusions */}
      <section aria-labelledby="pkg-inclusions-heading" className="border-b border-black">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-14 md:grid-cols-2">
          <div className="border border-black p-6">
            <p className="mb-2 text-xs uppercase tracking-wider">{sections.inclusions.label}</p>
            <h2 id="pkg-inclusions-heading" className="mb-4 text-2xl font-bold">
              {sections.inclusions.heading}
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {pkg.inclusions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="border border-black p-6">
            <p className="mb-2 text-xs uppercase tracking-wider">{sections.exclusions.label}</p>
            <h2 className="mb-4 text-2xl font-bold">{sections.exclusions.heading}</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {pkg.exclusions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 08 / Important Information */}
      <section aria-labelledby="pkg-important-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.importantInfo.label}</p>
          <h2 id="pkg-important-heading" className="mb-4 text-2xl font-bold">
            {sections.importantInfo.heading}
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            {pkg.importantInfo.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 09 / Trip Leader */}
      <section aria-labelledby="pkg-leader-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.tripLeader.label}</p>
          <div className="grid gap-6 border border-black p-6 md:grid-cols-3 md:items-center">
            <div className="flex h-44 items-center justify-center border border-black text-xs">
              [Photo Placeholder: {pkg.tripLeader.name}]
            </div>
            <div className="space-y-2 md:col-span-2">
              <h2 id="pkg-leader-heading" className="text-2xl font-bold">
                Led by {pkg.tripLeader.name}
              </h2>
              <p className="text-xs uppercase">{pkg.tripLeader.role}</p>
              <p className="text-sm leading-relaxed">{pkg.tripLeader.description}</p>
              <Link
                href={sections.tripLeader.linkHref}
                className="mt-2 inline-block text-sm underline"
              >
                {sections.tripLeader.linkLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10 / FAQs */}
      <section aria-labelledby="pkg-faq-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.faqs.label}</p>
          <h2 id="pkg-faq-heading" className="mb-6 text-2xl font-bold">
            {sections.faqs.heading}
          </h2>
          <div className="space-y-4">
            {pkg.faqs.map((faq) => (
              <details key={faq.question} open className="border border-black p-5">
                <summary className="cursor-pointer text-base font-bold">{faq.question}</summary>
                <p className="mt-2 text-sm leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 11 / Enquiry */}
      <section id="package-enquiry" aria-labelledby="pkg-enquiry-heading">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.enquiry.label}</p>
          <h2 id="pkg-enquiry-heading" className="mb-3 text-2xl font-bold">
            Enquire About {pkg.title}
          </h2>
          <p className="mb-6 max-w-2xl text-sm">{sections.enquiry.description}</p>

          <div className="mb-8 flex flex-wrap gap-4 text-sm">
            <a
              href={whatsappPkgHref}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-black px-5 py-2.5 font-bold"
            >
              {sections.enquiry.whatsappCta}
            </a>
            <a href={SITE_DATA.phoneHref} className="border border-black px-5 py-2.5">
              Call: {SITE_DATA.phonePlaceholder}
            </a>
          </div>

          <PackageEnquiryForm
            defaultDestination={`${pkg.title} (${pkg.destination})`}
            submitLabel={sections.enquiry.submitLabel}
          />
        </div>
      </section>

      {/* Previous / All Packages / Next Navigation */}
      <nav aria-label="Package pagination" className="border-t border-black">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm">
          <div>
            {prevPkg ? (
              <Link
                href={`/packages/${prevPkg.slug}`}
                className="inline-block border border-black px-4 py-2"
              >
                ← Previous: {prevPkg.title}
              </Link>
            ) : (
              <span className="inline-block border border-black px-4 py-2 opacity-40">
                ← No Previous Package
              </span>
            )}
          </div>

          <Link href="/packages" className="border border-black px-4 py-2 font-bold">
            All Packages
          </Link>

          <div>
            {nextPkg ? (
              <Link
                href={`/packages/${nextPkg.slug}`}
                className="inline-block border border-black px-4 py-2"
              >
                Next: {nextPkg.title} →
              </Link>
            ) : (
              <span className="inline-block border border-black px-4 py-2 opacity-40">
                No Next Package →
              </span>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}
