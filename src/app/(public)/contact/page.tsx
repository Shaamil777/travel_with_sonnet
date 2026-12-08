import { Suspense } from "react";
import type { Metadata } from "next";
import { CONTACT_PAGE_DATA } from "@/data/contact";
import { SITE_DATA } from "@/data/site";
import { ContactEnquiryWrapper } from "@/components/public/ContactEnquiryWrapper";

export const metadata: Metadata = {
  title: CONTACT_PAGE_DATA.metadata.title,
  description: CONTACT_PAGE_DATA.metadata.description,
};

export default function ContactPage() {
  const { intro, channels, formSection, mapSection } = CONTACT_PAGE_DATA;

  return (
    <div className="bg-white text-black">
      {/* 01 / Contact Introduction */}
      <section aria-labelledby="contact-intro-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="mb-2 text-xs uppercase tracking-wider">{intro.sectionLabel}</p>
          <h1 id="contact-intro-heading" className="mb-4 max-w-3xl text-4xl font-bold">
            {intro.heading}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed">{intro.description}</p>
        </div>
      </section>

      {/* 02 / Direct Contact Channels & Business Location */}
      <section aria-labelledby="contact-channels-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{channels.sectionLabel}</p>
          <h2 id="contact-channels-heading" className="mb-6 text-2xl font-bold">
            {channels.heading}
          </h2>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{channels.whatsapp.title}</h3>
              <p className="mt-2 text-sm">{channels.whatsapp.description}</p>
              <a
                href={SITE_DATA.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block border border-black px-4 py-2 text-xs font-bold"
              >
                {channels.whatsapp.ctaLabel}
              </a>
            </article>

            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{channels.phone.title}</h3>
              <p className="mt-2 text-sm">
                <a href={SITE_DATA.phoneHref} className="underline">
                  {SITE_DATA.phonePlaceholder}
                </a>
              </p>
              <p className="mt-2 text-xs">{channels.phone.note}</p>
            </article>

            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{channels.email.title}</h3>
              <p className="mt-2 text-sm">
                <a href={SITE_DATA.emailHref} className="underline">
                  {SITE_DATA.emailPlaceholder}
                </a>
              </p>
              <p className="mt-2 text-xs">{channels.email.note}</p>
            </article>

            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{channels.locationAndSocial.title}</h3>
              <p className="mt-2 text-sm">{SITE_DATA.locationPlaceholder}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <strong>Social:</strong>
                {SITE_DATA.socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 03 / Travel Enquiry Form */}
      <section aria-labelledby="contact-form-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{formSection.sectionLabel}</p>
          <h2 id="contact-form-heading" className="mb-3 text-2xl font-bold">
            {formSection.heading}
          </h2>
          <p className="mb-6 max-w-2xl text-sm">{formSection.description}</p>

          <Suspense
            fallback={<div className="border border-black p-6 text-sm">Loading enquiry form...</div>}
          >
            <ContactEnquiryWrapper />
          </Suspense>
        </div>
      </section>

      {/* 04 / Service Area & Interactive Map Placeholder */}
      <section aria-labelledby="contact-map-heading">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{mapSection.sectionLabel}</p>
          <h2 id="contact-map-heading" className="mb-4 text-2xl font-bold">
            {mapSection.heading}
          </h2>
          <div className="flex min-h-56 flex-col items-center justify-center border border-black p-6 text-center text-sm">
            <p className="font-bold">{mapSection.mapPlaceholderTitle}</p>
            <p className="mt-2">{SITE_DATA.locationPlaceholder}</p>
            <p className="mt-1 text-xs">{mapSection.serviceAreaNote}</p>
            <a
              href={SITE_DATA.mapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block border border-black px-4 py-2 text-xs font-medium"
            >
              Open Map Location
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
