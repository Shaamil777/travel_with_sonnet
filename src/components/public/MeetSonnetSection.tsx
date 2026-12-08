import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";

export function MeetSonnetSection() {
  const { meetSonnet } = HOME_PAGE_DATA;

  return (
    <section
      aria-labelledby="meet-sonnet-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{meetSonnet.sectionLabel}</p>

        <div className="grid gap-8 md:grid-cols-2 md:items-center">
          <div className="flex min-h-72 items-center justify-center border border-black p-6 text-center text-sm">
            [{meetSonnet.portraitPlaceholder}]
          </div>

          <div className="space-y-4">
            <h2 id="meet-sonnet-heading" className="text-3xl font-bold">
              {meetSonnet.heading}
            </h2>
            <blockquote className="border-l-2 border-black pl-4 text-base italic">
              &ldquo;{meetSonnet.leadQuote}&rdquo;
            </blockquote>
            {meetSonnet.story.map((paragraph, index) => (
              <p key={index} className="text-sm leading-relaxed">
                {paragraph}
              </p>
            ))}
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {meetSonnet.keyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                href={meetSonnet.cta.href}
                className="inline-block border border-black px-5 py-2.5 text-sm font-medium"
              >
                {meetSonnet.cta.label}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
