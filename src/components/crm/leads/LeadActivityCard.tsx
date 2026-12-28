"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRightLeft, CalendarClock, CirclePlus, Clock, History, MessageCircle,
  Pencil, Play, Plus, Square, StickyNote, UserCheck, type LucideIcon,
} from "lucide-react";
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

const ACTIVITY_ICON: Record<ActivityTypeValue, LucideIcon> = {
  CREATED: CirclePlus,
  STATUS_CHANGED: ArrowRightLeft,
  NOTE_ADDED: StickyNote,
  WHATSAPP_SENT: MessageCircle,
  ASSIGNED: UserCheck,
  FOLLOWUP_SET: CalendarClock,
  DRIP_ENROLLED: Play,
  DRIP_STOPPED: Square,
  EDITED: Pencil,
};

const FILTER_OPTIONS = [
  { value: "ALL", label: "All Events" },
  ...Object.entries(ACTIVITY_TYPE_LABEL).map(([value, label]) => ({ value, label })),
];

const fullDateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
  timeStyle: "long",
});

function relativeTime(timestamp: number, now: number) {
  const minutes = Math.floor((now - timestamp) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function LeadActivityCard({
  activities,
  noteText,
  onNoteChange,
  onAddNote,
  activityFilter,
  onFilterChange,
  busy,
}: LeadActivityCardProps) {
  // Keep the server and first client render identical, then use the viewer's clock.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 30_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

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
              options={FILTER_OPTIONS}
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
            <ul className="ml-3 space-y-5 border-l border-[var(--admin-border)] pl-5">
              {activities.map((act) => {
                const Icon = ACTIVITY_ICON[act.activityType];
                const date = new Date(act.createdAtIso);
                const fullDate = now === null
                  ? `${act.createdAt} UTC`
                  : fullDateFormatter.format(date);
                return (
                  <li key={act.id} className="relative text-xs">
                    <span
                      className={`absolute -left-[33px] grid size-6 place-items-center rounded-full ring-2 ring-[var(--admin-surface)] ${ACTIVITY_BADGE_STYLE[act.activityType]}`}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <div className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
                      <strong className="break-words font-semibold text-[var(--admin-text)]">
                        {act.userName || "System"}
                      </strong>
                      <span className="text-[11px] text-[var(--admin-text-muted)]">
                        {ACTIVITY_TYPE_LABEL[act.activityType]}
                      </span>
                      <time
                        dateTime={act.createdAtIso}
                        title={fullDate}
                        className="ml-auto text-[11px] whitespace-nowrap tabular-nums text-[var(--admin-text-muted)]"
                      >
                        {now === null ? fullDate : relativeTime(date.getTime(), now)}
                      </time>
                    </div>
                    <p className="mt-1 leading-relaxed whitespace-pre-wrap break-words text-[var(--admin-text)]">
                      {act.description}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
