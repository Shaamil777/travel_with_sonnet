"use client";

import { useState } from "react";
import { LEAD_SOURCES, LEAD_STAGES } from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface LeadsFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  sourceFilter: string;
  onSourceFilterChange: (value: string) => void;
  staffFilter: string;
  onStaffFilterChange: (value: string) => void;
  followupFilter: string;
  onFollowupFilterChange: (value: string) => void;
  dateFrom: string;
  onDateFromChange: (value: string) => void;
  dateTo: string;
  onDateToChange: (value: string) => void;
  staffUsers: CrmUserRecord[];
  isAdmin: boolean;
  filteredCount: number;
  totalCount: number;
  hasFilters: boolean;
  onResetFilters: () => void;
}

export function LeadsFilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sourceFilter,
  onSourceFilterChange,
  staffFilter,
  onStaffFilterChange,
  followupFilter,
  onFollowupFilterChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  staffUsers,
  isAdmin,
  filteredCount,
  totalCount,
  hasFilters,
  onResetFilters,
}: LeadsFilterBarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (statusFilter !== "ALL" ? 1 : 0) +
    (sourceFilter !== "ALL" ? 1 : 0) +
    (isAdmin && staffFilter !== "ALL" ? 1 : 0) +
    (followupFilter !== "ALL" ? 1 : 0) +
    (dateFrom !== "" ? 1 : 0) +
    (dateTo !== "" ? 1 : 0);

  return (
    <Card className="gap-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]">
      <div className="flex flex-col gap-3 md:grid md:grid-cols-12 md:items-center">
        <div className="flex min-w-0 items-center gap-2 md:col-span-4">
          <input
            type="text"
            aria-label="Search leads"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, phone, email, destination..."
            className="h-8 w-full min-w-0 flex-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] placeholder:text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-primary)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="shrink-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] md:hidden"
          >
            Filters ({activeFilterCount})
          </Button>
        </div>

        <div
          className={`${
            mobileFiltersOpen ? "grid" : "hidden"
          } grid-cols-1 gap-2.5 sm:grid-cols-2 md:col-span-8 md:grid ${
            isAdmin ? "md:grid-cols-4" : "md:grid-cols-3"
          } md:gap-3`}
        >
          <AdminSelect
            ariaLabel="Filter by stage"
            value={statusFilter}
            onChange={onStatusFilterChange}
            options={[
              { value: "ALL", label: "All Stages" },
              ...LEAD_STAGES.map((s) => ({ value: s.value, label: s.label })),
            ]}
          />
          <AdminSelect
            ariaLabel="Filter by source"
            value={sourceFilter}
            onChange={onSourceFilterChange}
            options={[
              { value: "ALL", label: "All Sources" },
              ...LEAD_SOURCES.map((s) => ({ value: s.value, label: s.label })),
            ]}
          />
          {isAdmin && (
            <AdminSelect
              ariaLabel="Filter by staff"
              value={staffFilter}
              onChange={onStaffFilterChange}
              options={[
                { value: "ALL", label: "All Staff" },
                { value: "UNASSIGNED", label: "Unassigned" },
                ...staffUsers.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          )}
          <AdminSelect
            ariaLabel="Filter by follow-up"
            value={followupFilter}
            onChange={onFollowupFilterChange}
            options={[
              { value: "ALL", label: "All Follow-ups" },
              { value: "OVERDUE", label: "Overdue" },
              { value: "TODAY", label: "Due Today" },
              { value: "UPCOMING", label: "Upcoming" },
              { value: "PENDING", label: "Any Pending" },
              { value: "NONE", label: "No Follow-up" },
            ]}
          />
        </div>
      </div>

      <div
        className={`${
          mobileFiltersOpen ? "flex" : "hidden"
        } flex-col gap-3 border-t border-[var(--admin-border)] pt-3 text-xs md:flex md:flex-row md:flex-wrap md:items-center md:justify-between`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-medium text-[var(--admin-text-muted)]">From:</span>
            <AdminDatePicker
              ariaLabel="Created from date"
              compact
              value={dateFrom}
              onChange={onDateFromChange}
              placeholder="Start date"
              className="w-full min-w-0 flex-1 sm:w-36 sm:flex-none"
            />
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-medium text-[var(--admin-text-muted)]">To:</span>
            <AdminDatePicker
              ariaLabel="Created to date"
              compact
              value={dateTo}
              onChange={onDateToChange}
              placeholder="End date"
              className="w-full min-w-0 flex-1 sm:w-36 sm:flex-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <span className="text-[var(--admin-text-muted)]">
            Showing{" "}
            <strong className="font-semibold text-[var(--admin-text)]">
              {filteredCount}
            </strong>{" "}
            of {totalCount} leads
          </span>
          {hasFilters && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onResetFilters}
              className="h-7 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)]"
            >
              Reset Filters
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
