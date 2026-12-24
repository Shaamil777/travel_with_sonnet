"use client";

import type { FormEvent } from "react";
import { Clock, History, Plus } from "lucide-react";
import {
  ACTIVITY_TYPE_LABEL,
  type ActivityTypeValue,
} from "@/lib/crmConstants";
import type { CrmActivityRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface LeadActivityCardProps {
  activities: CrmActivityRecord[];
  noteText: string;
  onNoteChange: (val: string) => void;
  onAddNote: (e: FormEvent) => void;
  activityFilter: string;
  onFilterChange: (val: string) => void;
  busy: boolean;
}

const ACTIVITY_BADGE_STYLE: Record<ActivityTypeValue, string> = {
  CREATED: "bg-[var(--admin-info-bg)] text-[var(--admin-info)]",
  STATUS_CHANGED:
    "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
  NOTE_ADDED: "bg-[var(--admin-surface-creme)] text-[var(--admin-text)]",
  WHATSAPP_SENT: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  ASSIGNED: "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]",
  FOLLOWUP_SET: "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
  DRIP_ENROLLED: "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]",
  DRIP_STOPPED: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
  EDITED: "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]",
};

const ACTIVITY_DOT_COLOR: Record<ActivityTypeValue, string> = {
  CREATED: "bg-[var(--admin-primary)]",
  STATUS_CHANGED: "bg-[var(--admin-accent)]",
  NOTE_ADDED: "bg-[#784ab3]",
  WHATSAPP_SENT: "bg-[var(--admin-success)]",
  ASSIGNED: "bg-[var(--admin-primary)]",
  FOLLOWUP_SET: "bg-[var(--admin-warning)]",
  DRIP_ENROLLED: "bg-[var(--admin-primary)]",
  DRIP_STOPPED: "bg-[var(--admin-danger)]",
  EDITED: "bg-[var(--admin-text-muted)]",
};

export function LeadActivityCard({
  activities,
  noteText,
  onNoteChange,
  onAddNote,
  activityFilter,
  onFilterChange,
  busy,
}: LeadActivityCardProps) {
  return (
    <Card className="min-w-0 w-full overflow-visible">
      <CardHeader className="border-b border-[var(--admin-border)]">
        <CardTitle className="flex items-center gap-2">
          <History
            className="h-4 w-4 text-[var(--admin-primary)]"
            aria-hidden="true"
          />
          Internal Notes &amp; Activity
        </CardTitle>
        <CardDescription>
          Append-only staff notes and complete audit trail
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={onAddNote} className="space-y-2.5">
          <textarea
            rows={3}
            aria-label="Add internal note"
            value={noteText}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Add an internal note (append-only)..."
            className="w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15"
          />
          <button
            type="submit"
            disabled={busy || !noteText.trim()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40 sm:w-auto"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Note
          </button>
        </form>

        <div className="space-y-3 border-t border-[var(--admin-border)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Timeline ({activities.length})
            </span>
            <AdminSelect
              ariaLabel="Filter activity timeline"
              compact
              value={activityFilter}
              onChange={onFilterChange}
              className="w-full sm:w-40"
              options={[
                { value: "ALL", label: "All Events" },
                { value: "NOTE_ADDED", label: "Notes Only" },
                { value: "STATUS_CHANGED", label: "Status Changes" },
                { value: "ASSIGNED", label: "Assignments" },
                { value: "WHATSAPP_SENT", label: "WhatsApp Sent" },
                { value: "DRIP_STOPPED", label: "Drip Stopped" },
              ]}
            />
          </div>

          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] px-4 py-6 text-center">
              <Clock
                className="h-5 w-5 text-[var(--admin-text-muted)]"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold text-[var(--admin-text)]">
                No matching activity entries
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                Try switching the event filter or add a new note above.
              </p>
            </div>
          ) : (
            <ul className="relative space-y-4 border-l-2 border-[var(--admin-border)] pl-4">
              {activities.map((act) => (
                <li key={act.id} className="relative text-xs">
                  <span
                    className={`absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full ring-2 ring-[var(--admin-surface)] ${ACTIVITY_DOT_COLOR[act.activityType]}`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ACTIVITY_BADGE_STYLE[act.activityType]}`}
                    >
                      {ACTIVITY_TYPE_LABEL[act.activityType]}
                    </span>
                    <span className="text-[11px] tabular-nums text-[var(--admin-text-muted)]">
                      {act.createdAt}
                    </span>
                  </div>
                  <p className="mt-1.5 break-words leading-relaxed text-[var(--admin-text)]">
                    {act.description}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                    By{" "}
                    <strong className="font-semibold text-[var(--admin-text)]">
                      {act.userName}
                    </strong>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
