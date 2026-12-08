import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";

export function StrangersCampsSection() {
  const { strangersCamps } = HOME_PAGE_DATA;

  return (
    <section
      aria-labelledby="strangers-camps-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{strangersCamps.sectionLabel}</p>
        <h2 id="strangers-camps-heading" className="mb-4 max-w-3xl text-3xl font-bold">
          {strangersCamps.heading}
        </h2>
        <p className="mb-8 max-w-3xl text-base leading-relaxed">{strangersCamps.description}</p>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="border border-black p-6">
            <h3 className="mb-3 text-lg font-bold">{strangersCamps.highlightsHeading}</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {strangersCamps.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="border border-black p-6">
            <h3 className="mb-3 text-lg font-bold">{strangersCamps.stepsHeading}</h3>
            <ol className="space-y-3 text-sm">
              {strangersCamps.steps.map((s) => (
                <li key={s.step} className="border-b border-black pb-2 last:border-b-0 last:pb-0">
                  <strong>
                    Step {s.step}: {s.title}
                  </strong>
                  <p>{s.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href={strangersCamps.primaryCta.href}
            className="border border-black px-5 py-2.5 text-sm font-medium"
          >
            {strangersCamps.primaryCta.label}
          </Link>
          <Link href={strangersCamps.secondaryCta.href} className="border border-black px-5 py-2.5 text-sm">
            {strangersCamps.secondaryCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
