import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import type { HomePageContent } from "@/types/cmsPage";

export function MeetSonnetSection({ data }: { data?: HomePageContent["meetSonnet"] }) {
  const fallback = HOME_PAGE_DATA.meetSonnet;
  const heading = data?.heading || fallback.heading;
  const leadQuote = data?.leadQuote || fallback.leadQuote;
  const story = data?.story ?? fallback.story;
  const keyPoints = data?.keyPoints ?? fallback.keyPoints;
  const portraitImage = data?.portraitImage || "";
  const portraitAlt = data?.portraitAlt || fallback.portraitPlaceholder;
  const ctaLabel = data?.ctaLabel || fallback.cta.label;
  const ctaHref = data?.ctaHref || fallback.cta.href;

  return (
    <section
      aria-labelledby="meet-sonnet-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{fallback.sectionLabel}</p>

        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <div className="flex min-h-72 items-center justify-center overflow-hidden border border-black p-6 text-center text-sm">
            {portraitImage.startsWith("/uploads/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={portraitImage}
                alt={portraitAlt}
                className="max-h-72 w-full object-cover"
              />
            ) : (
              <span>[{portraitAlt}]</span>
            )}
          </div>

          <div className="space-y-4">
            <h2 id="meet-sonnet-heading" className="text-3xl font-bold">
              {heading}
            </h2>
            <blockquote className="border-l-2 border-black pl-4 text-base italic">
              &ldquo;{leadQuote}&rdquo;
            </blockquote>
            {story.map((paragraph, index) => (
              <p key={index} className="text-sm leading-relaxed">
                {paragraph}
              </p>
            ))}
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                href={ctaHref}
                className="inline-block border border-black px-5 py-2.5 text-sm font-medium"
              >
                {ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
