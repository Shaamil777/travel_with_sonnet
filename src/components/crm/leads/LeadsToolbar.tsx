"use client";

export interface LeadsToolbarProps {
  viewMode: "table" | "pipeline";
  onViewModeChange: (mode: "table" | "pipeline") => void;
  onExportCsv: () => void;
  onAddLead: () => void;
}

export function LeadsToolbar({
  viewMode,
  onViewModeChange,
  onExportCsv,
  onAddLead,
}: LeadsToolbarProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
      <div>
        <p className="text-xs uppercase tracking-wider">02 / Leads &amp; Sales Pipeline</p>
        <h1 className="mt-1 text-2xl font-bold">Customer Enquiries</h1>
        <p className="mt-1 text-xs">
          Track website and manual enquiries across all six sales stages.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          onClick={() => onViewModeChange("table")}
          className={`border border-black px-3 py-2 ${viewMode === "table" ? "font-bold underline" : ""}`}
        >
          Table View
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange("pipeline")}
          className={`border border-black px-3 py-2 ${viewMode === "pipeline" ? "font-bold underline" : ""}`}
        >
          Pipeline Board
        </button>
        <button type="button" onClick={onExportCsv} className="border border-black px-3 py-2">
          Export CSV
        </button>
        <button
          type="button"
          onClick={onAddLead}
          className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 font-bold text-white transition-colors hover:bg-[var(--admin-primary-hover)]"
        >
          + Add Manual Lead
        </button>
      </div>
    </div>
  );
}
