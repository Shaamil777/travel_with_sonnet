"use client";

import { LEAD_SOURCES, LEAD_STAGES } from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";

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
  return (
    <div className="space-y-3 border border-black p-4">
      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        <input
          type="text"
          aria-label="Search leads"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search name, phone, email, destination..."
          className="border border-black bg-white px-3 py-2 text-xs text-black md:col-span-2"
        />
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span>From:</span>
            <AdminDatePicker
              ariaLabel="Created from date"
              compact
              value={dateFrom}
              onChange={onDateFromChange}
              placeholder="Start date"
              className="w-36"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span>To:</span>
            <AdminDatePicker
              ariaLabel="Created to date"
              compact
              value={dateTo}
              onChange={onDateToChange}
              placeholder="End date"
              className="w-36"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span>
            Showing <strong>{filteredCount}</strong> of {totalCount} leads
          </span>
          {hasFilters && (
            <button type="button" onClick={onResetFilters} className="border border-black px-2 py-0.5 underline">
              Reset Filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
