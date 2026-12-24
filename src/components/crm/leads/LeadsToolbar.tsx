"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface LeadsToolbarProps {
  viewMode: "table" | "pipeline";
  onViewModeChange: (mode: "table" | "pipeline") => void;
  onExportCsv: () => void;
  onAddLead: () => void;
  filteredCount: number;
  totalCount: number;
}

export function LeadsToolbar({
  viewMode,
  onViewModeChange,
  onExportCsv,
  onAddLead,
  filteredCount,
  totalCount,
}: LeadsToolbarProps) {
  const countLabel =
    filteredCount === totalCount
      ? `${totalCount} ${totalCount === 1 ? "lead" : "leads"}`
      : `${filteredCount} of ${totalCount} leads`;

  return (
    <div className="flex flex-col gap-4 border-b border-[var(--admin-border)] pb-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
          02 / Leads &amp; Sales Pipeline
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Customer Enquiries
          </h1>
          <Badge
            variant="secondary"
            className="rounded-full border border-[var(--admin-border)] bg-[var(--admin-primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--admin-primary)]"
          >
            {countLabel}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-[var(--admin-text-muted)]">
          Track website and manual enquiries across all six sales stages.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="View mode"
          className="inline-flex max-w-full items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] p-0.5 shadow-[var(--admin-shadow-sm)]"
        >
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={viewMode === "table"}
            onClick={() => onViewModeChange("table")}
            className={`h-7 rounded-[var(--admin-radius-sm)] px-3 text-xs font-semibold transition-colors ${
              viewMode === "table"
                ? "bg-[var(--admin-primary)] text-white shadow-[var(--admin-shadow-sm)] hover:bg-[var(--admin-primary-hover)] hover:text-white"
                : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface)] hover:text-[var(--admin-text)]"
            }`}
          >
            Table
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={viewMode === "pipeline"}
            onClick={() => onViewModeChange("pipeline")}
            className={`h-7 rounded-[var(--admin-radius-sm)] px-3 text-xs font-semibold transition-colors ${
              viewMode === "pipeline"
                ? "bg-[var(--admin-primary)] text-white shadow-[var(--admin-shadow-sm)] hover:bg-[var(--admin-primary-hover)] hover:text-white"
                : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface)] hover:text-[var(--admin-text)]"
            }`}
          >
            Pipeline
          </Button>
        </div>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onExportCsv}
          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)]"
        >
          Export CSV
        </Button>

        <Button
          type="button"
          size="sm"
          variant="default"
          onClick={onAddLead}
          className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 text-xs font-bold text-white shadow-[var(--admin-shadow-sm)] hover:bg-[var(--admin-primary-hover)]"
        >
          + Add Manual Lead
        </Button>
      </div>
    </div>
  );
}
