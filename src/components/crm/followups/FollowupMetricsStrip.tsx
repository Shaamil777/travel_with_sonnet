import type { FollowupMetrics } from "./FollowupsWorkspace";

export function FollowupMetricsStrip({ metrics }: { metrics: FollowupMetrics }) {
  const cards = [
    ["Overdue Follow-ups", metrics.overdue, "bg-[#fff0ed]"],
    ["Due Today", metrics.dueToday, "bg-[#fff4b8]"],
    ["WhatsApp Delivery Rate", `${metrics.deliveryRate}%`, "bg-[#eee7ff]"],
    ["WhatsApp Read Rate", `${metrics.readRate}%`, "bg-[#eee7ff]"],
    ["Active Drip Enrollments", metrics.activeDrips, "bg-[#fffaf0]"],
  ];
  return (
    <section aria-label="Follow-up metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map(([label, value, color]) => (
        <div key={String(label)} className={`border border-black p-4 ${color}`}>
          <p className="text-[11px] font-bold uppercase tracking-wide">{label}</p>
          <p className="mt-2 text-3xl font-bold">{value}</p>
        </div>
      ))}
    </section>
  );
}
