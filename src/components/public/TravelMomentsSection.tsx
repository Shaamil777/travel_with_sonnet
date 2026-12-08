import { HOME_PAGE_DATA } from "@/data/home";

export function TravelMomentsSection() {
  const { travelMoments } = HOME_PAGE_DATA;

  return (
    <section
      aria-labelledby="travel-moments-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{travelMoments.sectionLabel}</p>
        <h2 id="travel-moments-heading" className="mb-3 text-3xl font-bold">
          {travelMoments.heading}
        </h2>
        <p className="mb-8 max-w-2xl text-sm">{travelMoments.description}</p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {travelMoments.items.map((moment) => (
            <figure key={moment.id} className="border border-black p-4">
              <div className="flex h-44 items-center justify-center border border-black text-center text-xs">
                [{moment.type} Placeholder: {moment.title}]
              </div>
              <figcaption className="mt-3 text-xs">
                <p className="font-bold">{moment.title}</p>
                <p>
                  {moment.location} · {moment.type}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
