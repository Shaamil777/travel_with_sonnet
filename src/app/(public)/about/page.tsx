import type { Metadata } from "next";
import Link from "next/link";
import { ABOUT_PAGE_DATA } from "@/data/about";
import { SITE_DATA } from "@/data/site";
import { getCmsPage } from "@/lib/cmsStore";
import { FinalCtaSection } from "@/components/public/shared/FinalCtaSection";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const cmsPage = await getCmsPage("about");
  return {
    title: cmsPage?.seo.metaTitle || ABOUT_PAGE_DATA.metadata.title,
    description: cmsPage?.seo.metaDescription || ABOUT_PAGE_DATA.metadata.description,
  };
}

export default async function AboutPage() {
  const [cmsPage, homePage] = await Promise.all([getCmsPage("about"), getCmsPage("home")]);
  const ac = cmsPage?.status === "Published" ? cmsPage.aboutContent : undefined;

  const brandIntro = ac?.brandIntro ?? ABOUT_PAGE_DATA.brandIntro;
  const story = ac?.story ?? ABOUT_PAGE_DATA.story;
  const founder = ac?.founder ?? {
    heading: ABOUT_PAGE_DATA.founder.heading,
    paragraphs: ABOUT_PAGE_DATA.founder.paragraphs,
    portraitImage: "",
    portraitAlt: ABOUT_PAGE_DATA.founder.portraitPlaceholder,
  };
  const approach = ac?.approach ?? ABOUT_PAGE_DATA.approach;
  const operations = ac?.operations ?? ABOUT_PAGE_DATA.operations;
  const philosophy = ac?.philosophy ?? ABOUT_PAGE_DATA.philosophy;
  const milestone = ac?.milestone ?? ABOUT_PAGE_DATA.milestone;
  const testimonialsHeading = ac?.testimonialsHeading ?? ABOUT_PAGE_DATA.testimonials.heading;
  const testimonials =
    homePage?.status === "Published" && homePage.homeContent?.testimonials.items
      ? homePage.homeContent.testimonials.items
      : SITE_DATA.testimonials;

  return (
    <div className="bg-white text-black">
      {/* 01 / Brand Introduction */}
      <section aria-labelledby="about-intro-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.brandIntro.sectionLabel}
          </p>
          <h1 id="about-intro-heading" className="mb-4 max-w-3xl text-4xl font-bold">
            {brandIntro.heading}
          </h1>
          <blockquote className="mb-5 border-l-2 border-black pl-4 text-base italic">
            &ldquo;{brandIntro.centralIdea}&rdquo;
          </blockquote>
          <p className="max-w-3xl text-base leading-relaxed">{brandIntro.description}</p>
        </div>
      </section>

      {/* 02 / The Story Behind Travel with Sonnet */}
      <section aria-labelledby="about-story-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.story.sectionLabel}
          </p>
          <h2 id="about-story-heading" className="mb-4 text-3xl font-bold">
            {story.heading}
          </h2>
          <div className="max-w-3xl space-y-4 text-sm leading-relaxed">
            {story.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* 03 / Meet the Founder — Sonnet */}
      <section aria-labelledby="about-founder-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.founder.sectionLabel}
          </p>
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div className="flex min-h-72 items-center justify-center overflow-hidden border border-black p-6 text-center text-sm">
              {founder.portraitImage?.startsWith("/uploads/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={founder.portraitImage}
                  alt={founder.portraitAlt}
                  className="max-h-72 w-full object-cover"
                />
              ) : (
                <span>[{founder.portraitAlt}]</span>
              )}
            </div>
            <div className="space-y-4">
              <h2 id="about-founder-heading" className="text-3xl font-bold">
                {founder.heading}
              </h2>
              {founder.paragraphs.map((p, i) => (
                <p key={i} className="text-sm leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 04 / Planning & Leading Approach */}
      <section aria-labelledby="about-approach-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.approach.sectionLabel}
          </p>
          <h2 id="about-approach-heading" className="mb-8 text-3xl font-bold">
            {approach.heading}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {approach.steps.map((step, index) => (
              <article key={step.title} className="border border-black p-5">
                <p className="text-xs uppercase">Step 0{index + 1}</p>
                <h3 className="mt-1 text-base font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{step.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 05 / How Travel with Sonnet Operates */}
      <section aria-labelledby="about-operations-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.operations.sectionLabel}
          </p>
          <h2 id="about-operations-heading" className="mb-4 text-3xl font-bold">
            {operations.heading}
          </h2>
          <ul className="max-w-3xl list-disc space-y-2 pl-5 text-sm leading-relaxed">
            {operations.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 06 / Travel Philosophy */}
      <section aria-labelledby="about-philosophy-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.philosophy.sectionLabel}
          </p>
          <h2 id="about-philosophy-heading" className="mb-8 text-3xl font-bold">
            {philosophy.heading}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {philosophy.pillars.map((pillar) => (
              <article key={pillar.title} className="border border-black p-5">
                <h3 className="text-base font-bold">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{pillar.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 07 / Milestone & Track Record */}
      <section aria-labelledby="about-milestone-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.milestone.sectionLabel}
          </p>
          <h2 id="about-milestone-heading" className="mb-4 text-3xl font-bold">
            {milestone.heading}
          </h2>
          <div className="mb-6 border border-black p-5 text-sm">
            <p className="font-bold">{milestone.metricTitle}</p>
            <p className="mt-1">{milestone.metricNote}</p>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            {milestone.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 08 / Customer Testimonials */}
      <section aria-labelledby="about-testimonials-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">
            {ABOUT_PAGE_DATA.testimonials.sectionLabel}
          </p>
          <h2 id="about-testimonials-heading" className="mb-8 text-3xl font-bold">
            {testimonialsHeading}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between border border-black p-6"
              >
                <p className="text-sm leading-relaxed">&ldquo;{item.review}&rdquo;</p>
                <div className="mt-6 border-t border-black pt-4 text-xs">
                  <p className="font-bold">{item.customerName}</p>
                  <p>Trip: {item.tripReference}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 09 / CTA to Explore Journeys */}
      <div className="border-b border-black">
        <FinalCtaSection sectionLabel={ABOUT_PAGE_DATA.ctaSectionLabel} />
      </div>

      <div className="mx-auto max-w-6xl px-6 py-6 text-xs">
        <Link href={ABOUT_PAGE_DATA.backLink.href} className="underline">
          {ABOUT_PAGE_DATA.backLink.label}
        </Link>
      </div>
    </div>
  );
}
