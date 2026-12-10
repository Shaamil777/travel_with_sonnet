import { Suspense } from "react";
import type { Metadata } from "next";
import { CONTACT_PAGE_DATA } from "@/data/contact";
import { SITE_DATA } from "@/data/site";
import { getCmsPage } from "@/lib/cmsStore";
import { ContactEnquiryWrapper } from "@/components/public/contact/ContactEnquiryWrapper";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const cmsPage = await getCmsPage("contact");
  return {
    title: cmsPage?.seo.metaTitle || CONTACT_PAGE_DATA.metadata.title,
    description: cmsPage?.seo.metaDescription || CONTACT_PAGE_DATA.metadata.description,
  };
}

export default async function ContactPage() {
  const fallback = CONTACT_PAGE_DATA;
  const cmsPage = await getCmsPage("contact");
  const cc = cmsPage?.status === "Published" ? cmsPage.contactContent : undefined;

  const introHeading = cc?.intro.heading || fallback.intro.heading;
  const introDesc = cc?.intro.description || fallback.intro.description;
  const channelsHeading = cc?.channels.heading || fallback.channels.heading;
  const whatsappTitle = cc?.channels.whatsappTitle || fallback.channels.whatsapp.title;
  const whatsappDesc = cc?.channels.whatsappDescription || fallback.channels.whatsapp.description;
  const whatsappCta = cc?.channels.whatsappCtaLabel || fallback.channels.whatsapp.ctaLabel;
  const whatsappHref = cc?.channels.whatsappHref || SITE_DATA.whatsappHref;
  const phoneTitle = cc?.channels.phoneTitle || fallback.channels.phone.title;
  const phone = cc?.channels.phoneNumber || SITE_DATA.phonePlaceholder;
  const phoneNote = cc?.channels.phoneNote ?? fallback.channels.phone.note;
  const emailTitle = cc?.channels.emailTitle || fallback.channels.email.title;
  const email = cc?.channels.emailAddress || SITE_DATA.emailPlaceholder;
  const emailNote = cc?.channels.emailNote ?? fallback.channels.email.note;
  const locationTitle = cc?.channels.locationTitle || fallback.channels.locationAndSocial.title;
  const location = cc?.channels.locationText || SITE_DATA.locationPlaceholder;
  const socialLinks = cc?.channels.socialLinks ?? SITE_DATA.socialLinks;
  const formHeading = cc?.formSection.heading || fallback.formSection.heading;
  const formDesc = cc?.formSection.description || fallback.formSection.description;
  const formSubmitLabel = cc?.formSection.submitLabel || fallback.formSection.submitLabel;
  const mapHeading = cc?.mapSection.heading || fallback.mapSection.heading;
  const mapHref = cc?.mapSection.mapHref || SITE_DATA.mapHref;
  const serviceAreaNote = cc?.mapSection.serviceAreaNote || fallback.mapSection.serviceAreaNote;

  return (
    <div className="bg-white text-black">
      {/* 01 / Contact Introduction */}
      <section aria-labelledby="contact-intro-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="mb-2 text-xs uppercase tracking-wider">{fallback.intro.sectionLabel}</p>
          <h1 id="contact-intro-heading" className="mb-4 max-w-3xl text-4xl font-bold">
            {introHeading}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed">{introDesc}</p>
        </div>
      </section>

      {/* 02 / Direct Contact Channels & Business Location */}
      <section aria-labelledby="contact-channels-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{fallback.channels.sectionLabel}</p>
          <h2 id="contact-channels-heading" className="mb-6 text-2xl font-bold">
            {channelsHeading}
          </h2>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{whatsappTitle}</h3>
              <p className="mt-2 text-sm">{whatsappDesc}</p>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block border border-black px-4 py-2 text-xs font-bold"
              >
                {whatsappCta}
              </a>
            </article>

            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{phoneTitle}</h3>
              <p className="mt-2 text-sm">
                <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="underline">
                  {phone}
                </a>
              </p>
              <p className="mt-2 text-xs">{phoneNote}</p>
            </article>

            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{emailTitle}</h3>
              <p className="mt-2 text-sm">
                <a href={`mailto:${email}`} className="underline">
                  {email}
                </a>
              </p>
              <p className="mt-2 text-xs">{emailNote}</p>
            </article>

            <article className="border border-black p-5">
              <h3 className="text-sm font-bold uppercase">{locationTitle}</h3>
              <p className="mt-2 text-sm">{location}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <strong>Social:</strong>
                {socialLinks.map((social) => (
                  <a
                    key={`${social.label}-${social.href}`}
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
          <p className="mb-2 text-xs uppercase tracking-wider">
            {fallback.formSection.sectionLabel}
          </p>
          <h2 id="contact-form-heading" className="mb-3 text-2xl font-bold">
            {formHeading}
          </h2>
          <p className="mb-6 max-w-2xl text-sm">{formDesc}</p>

          <Suspense
            fallback={<div className="border border-black p-6 text-sm">Loading enquiry form...</div>}
          >
            <ContactEnquiryWrapper submitLabel={formSubmitLabel} />
          </Suspense>
        </div>
      </section>

      {/* 04 / Service Area & Interactive Map Placeholder */}
      <section aria-labelledby="contact-map-heading">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {fallback.mapSection.sectionLabel}
          </p>
          <h2 id="contact-map-heading" className="mb-4 text-2xl font-bold">
            {mapHeading}
          </h2>
          <div className="flex min-h-56 flex-col items-center justify-center border border-black p-6 text-center text-sm">
            <p className="font-bold">{fallback.mapSection.mapPlaceholderTitle}</p>
            <p className="mt-2">{location}</p>
            <p className="mt-1 text-xs">{serviceAreaNote}</p>
            <a
              href={mapHref}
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
