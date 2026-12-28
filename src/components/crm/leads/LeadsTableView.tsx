"use client";

import Link from "next/link";
import {
  LEAD_SOURCE_LABEL,
  LEAD_STAGE_LABEL,
  LEAD_STAGES,
  getFollowupState,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmUserRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface LeadsTableViewProps {
  leads: CrmLeadRecord[];
  staffUsers: CrmUserRecord[];
  staffMap: Map<string, string>;
  isAdmin: boolean;
  busy: boolean;
  selected: Set<string>;
  onSelect: (ids: Set<string>) => void;
  onUpdateStage: (leadId: string, nextStage: LeadStageValue) => void;
  onUpdateAssignee: (leadId: string, nextStaffId: string) => void;
}

const STAGE_BADGE_CLASSES: Record<LeadStageValue, string> = {
  NEW: "border-[var(--admin-primary)]/20 bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]",
  CONTACTED:
    "border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-sidebar-bg)]",
  FOLLOW_UP:
    "border-[var(--admin-accent)]/40 bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
  INTERESTED:
    "border-[var(--admin-primary)] bg-transparent text-[var(--admin-primary)]",
  CONVERTED:
    "border-[var(--admin-success)]/25 bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  LOST: "border-[var(--admin-danger)]/25 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
};

const FOLLOWUP_BADGE_CLASSES: Record<"OVERDUE" | "TODAY", string> = {
  OVERDUE:
    "border-[var(--admin-danger)]/25 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
  TODAY:
    "border-[var(--admin-accent)]/40 bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
};

function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function LeadsTableView({
  leads,
  staffUsers,
  staffMap,
  isAdmin,
  busy,
  selected,
  onSelect,
  onUpdateStage,
  onUpdateAssignee,
}: LeadsTableViewProps) {
  const checkboxStyle = "size-4 shrink-0 cursor-pointer accent-[var(--admin-primary)] disabled:cursor-not-allowed";
  const selectAll = (
    <input
      type="checkbox"
      className={checkboxStyle}
      aria-label="Select all filtered leads"
      disabled={busy}
      checked={selected.size === leads.length}
      ref={(node) => {
        if (node) node.indeterminate = selected.size > 0 && selected.size < leads.length;
      }}
      onChange={(event) => onSelect(new Set(event.target.checked ? leads.map((lead) => lead.id) : []))}
    />
  );

  const checkbox = (lead: CrmLeadRecord) => (
    <input
      type="checkbox"
      className={checkboxStyle}
      aria-label={`Select ${lead.name}`}
      disabled={busy}
      checked={selected.has(lead.id)}
      onChange={(event) => {
        const next = new Set(selected);
        if (event.target.checked) next.add(lead.id);
        else next.delete(lead.id);
        onSelect(next);
      }}
    />
  );

  const stageOptions = LEAD_STAGES.map((s) => ({ value: s.value, label: s.label }));
  const staffOptions = [
    { value: "", label: "Unassigned" },
    ...staffUsers.map((u) => ({ value: u.id, label: u.name })),
  ];

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden md:block">
        <Card className="gap-0 overflow-visible rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] py-0 text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] [&_[data-slot=table-container]]:overflow-visible">
          <Table className="text-xs">
            <TableHeader className="bg-[var(--admin-surface-creme)] [&_tr]:border-b [&_tr]:border-[var(--admin-border)] [&_tr]:hover:bg-transparent">
              <TableRow className="border-b border-[var(--admin-border)] hover:bg-transparent">
                <TableHead className="w-9 rounded-tl-[var(--admin-radius-md)] pl-3">{selectAll}</TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Customer
                </TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Trip Interest
                </TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Source
                </TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Stage
                </TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Assigned To
                </TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Next Follow-up
                </TableHead>
                <TableHead className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Created
                </TableHead>
                <TableHead className="rounded-tr-[var(--admin-radius-md)] px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => {
                const fState = getFollowupState(lead.nextFollowupDate, lead.status);
                const assignedName = lead.assignedToUserId
                  ? staffMap.get(lead.assignedToUserId) ?? "Unassigned"
                  : "Unassigned";

                return (
                  <TableRow
                    key={lead.id}
                    className="border-b border-[var(--admin-border)] transition-colors hover:bg-[var(--admin-surface-creme)]/55"
                  >
                    <TableCell className="py-3 pl-3 align-top">{checkbox(lead)}</TableCell>
                    <TableCell className="max-w-[210px] px-3 py-3 align-top whitespace-normal">
                      <p className="font-semibold text-[var(--admin-text)] break-words">
                        {lead.name}
                      </p>
                      <p className="mt-0.5 text-[var(--admin-text-muted)]">
                        {lead.phone}
                      </p>
                      <p className="text-[var(--admin-text-muted)] break-all">
                        {lead.email}
                      </p>
                      {lead.isOptedOut && (
                        <Badge
                          variant="outline"
                          className="mt-1.5 rounded-full border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-danger)]"
                        >
                          WA Opted Out
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="max-w-[210px] px-3 py-3 align-top whitespace-normal">
                      <p className="font-semibold text-[var(--admin-text)] break-words">
                        {lead.destination || "—"}
                      </p>
                      <p className="mt-0.5 text-[var(--admin-text-muted)] break-words">
                        {lead.travelDates || "Dates flexible"}
                      </p>
                      {lead.numTravelers && (
                        <p className="text-[var(--admin-text-muted)]">
                          Group: {lead.numTravelers}
                        </p>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 align-top text-[var(--admin-text)]">
                      {LEAD_SOURCE_LABEL[lead.source]}
                    </TableCell>

                    <TableCell className="px-3 py-3 align-top">
                      <div className="space-y-1.5">
                        <Badge
                          variant="outline"
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STAGE_BADGE_CLASSES[lead.status]}`}
                        >
                          {LEAD_STAGE_LABEL[lead.status]}
                        </Badge>
                        <AdminSelect
                          ariaLabel={`Stage for ${lead.name}`}
                          compact
                          disabled={busy}
                          value={lead.status}
                          onChange={(v) => onUpdateStage(lead.id, v as LeadStageValue)}
                          options={stageOptions}
                          className="w-32"
                        />
                      </div>
                    </TableCell>

                    <TableCell className="px-3 py-3 align-top whitespace-normal">
                      {isAdmin ? (
                        <AdminSelect
                          ariaLabel={`Assign staff for ${lead.name}`}
                          compact
                          disabled={busy}
                          value={lead.assignedToUserId ?? ""}
                          onChange={(v) => onUpdateAssignee(lead.id, v)}
                          options={staffOptions}
                          className="w-32"
                        />
                      ) : (
                        <span className="text-[var(--admin-text)] break-words">
                          {assignedName}
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 align-top">
                      {lead.nextFollowupDate ? (
                        <div className="space-y-1">
                          <p className="text-[var(--admin-text)]">
                            {lead.nextFollowupDate}
                          </p>
                          {(fState === "OVERDUE" || fState === "TODAY") && (
                            <Badge
                              variant="outline"
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${FOLLOWUP_BADGE_CLASSES[fState]}`}
                            >
                              {fState}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-[var(--admin-text-muted)]">—</span>
                      )}
                    </TableCell>

                    <TableCell className="px-3 py-3 align-top text-[var(--admin-text-muted)]">
                      {lead.createdAt}
                    </TableCell>

                    <TableCell className="px-3 py-3 text-right align-top">
                      <Button
                        asChild
                        size="xs"
                        variant="secondary"
                        className="rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-1 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)]"
                      >
                        <Link href={`/crm/leads/${lead.id}`}>Open →</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Mobile Card List View */}
      <div className="space-y-3 md:hidden">
        <label className="flex items-center gap-2 py-2 text-xs font-semibold text-[var(--admin-text)]">
          {selectAll} Select All ({leads.length})
        </label>
        {leads.map((lead) => {
          const fState = getFollowupState(lead.nextFollowupDate, lead.status);
          const assignedName = lead.assignedToUserId
            ? staffMap.get(lead.assignedToUserId) ?? "Unassigned"
            : "Unassigned";

          return (
            <Card
              key={lead.id}
              className="gap-3 overflow-visible rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]"
            >
              {/* Top: Name, follow-up badge, stage badge, opt-out badge */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                {checkbox(lead)}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--admin-text)] break-words">
                    {lead.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)] break-all">
                    {lead.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {(fState === "OVERDUE" || fState === "TODAY") && (
                    <Badge
                      variant="outline"
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${FOLLOWUP_BADGE_CLASSES[fState]}`}
                    >
                      {fState}
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STAGE_BADGE_CLASSES[lead.status]}`}
                  >
                    {LEAD_STAGE_LABEL[lead.status]}
                  </Badge>
                  {lead.isOptedOut && (
                    <Badge
                      variant="outline"
                      className="rounded-full border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-danger)]"
                    >
                      WA Opted Out
                    </Badge>
                  )}
                </div>
              </div>

              {/* Middle: Destination, travel dates, clickable tel: phone, source, assigned staff */}
              <dl className="grid grid-cols-1 gap-1.5 border-y border-[var(--admin-border)] py-3 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <dt className="shrink-0 font-medium text-[var(--admin-text-muted)]">
                    Destination
                  </dt>
                  <dd className="min-w-0 text-right font-semibold text-[var(--admin-text)] break-words">
                    {lead.destination || "—"}
                  </dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <dt className="shrink-0 font-medium text-[var(--admin-text-muted)]">
                    Travel Dates
                  </dt>
                  <dd className="min-w-0 text-right text-[var(--admin-text)] break-words">
                    {lead.travelDates || "Dates flexible"}
                    {lead.numTravelers ? ` · Group: ${lead.numTravelers}` : ""}
                  </dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <dt className="shrink-0 font-medium text-[var(--admin-text-muted)]">
                    Phone
                  </dt>
                  <dd className="text-right">
                    <a
                      href={toTelHref(lead.phone)}
                      className="font-semibold text-[var(--admin-primary)] underline underline-offset-2 hover:text-[var(--admin-primary-hover)]"
                    >
                      {lead.phone}
                    </a>
                  </dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <dt className="shrink-0 font-medium text-[var(--admin-text-muted)]">
                    Source
                  </dt>
                  <dd className="text-right text-[var(--admin-text)]">
                    {LEAD_SOURCE_LABEL[lead.source]}
                  </dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <dt className="shrink-0 font-medium text-[var(--admin-text-muted)]">
                    Assigned To
                  </dt>
                  <dd className="min-w-0 text-right text-[var(--admin-text)] break-words">
                    {assignedName}
                  </dd>
                </div>
                {lead.nextFollowupDate && (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <dt className="shrink-0 font-medium text-[var(--admin-text-muted)]">
                      Next Follow-up
                    </dt>
                    <dd className="text-right text-[var(--admin-text)]">
                      {lead.nextFollowupDate}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Bottom: Stage AdminSelect and "Open Lead →" button */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <AdminSelect
                    ariaLabel={`Stage for ${lead.name}`}
                    compact
                    disabled={busy}
                    value={lead.status}
                    onChange={(v) => onUpdateStage(lead.id, v as LeadStageValue)}
                    options={stageOptions}
                    className="w-full"
                  />
                </div>
                <Button
                  asChild
                  size="sm"
                  variant="default"
                  className="shrink-0 rounded-full bg-[var(--admin-primary)] px-4 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] hover:bg-[var(--admin-primary-hover)]"
                >
                  <Link href={`/crm/leads/${lead.id}`}>Open Lead →</Link>
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
