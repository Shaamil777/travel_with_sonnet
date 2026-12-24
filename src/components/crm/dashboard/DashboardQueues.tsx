"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck2, Clock } from "lucide-react";
import {
  ACTIVITY_TYPE_LABEL,
  LEAD_STAGE_LABEL,
  getFollowupState,
  type ActivityTypeValue,
} from "@/lib/crmConstants";
import type { CrmActivityRecord, CrmLeadRecord } from "@/data/crm";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DashboardQueuesProps {
  attentionQueue: CrmLeadRecord[];
  activities: CrmActivityRecord[];
  userMap: Map<string, string>;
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

export function DashboardQueues({
  attentionQueue,
  activities,
  userMap,
}: DashboardQueuesProps) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Follow-up Attention Queue */}
      <Card>
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle id="followup-queue-heading">
            Follow-up Attention Queue ({attentionQueue.length})
          </CardTitle>
          <CardDescription>
            Overdue and due-today leads requiring action
          </CardDescription>
          <CardAction>
            <Link
              href="/crm/leads?followup=OVERDUE"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--admin-primary)] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardAction>
        </CardHeader>

        <CardContent>
          {attentionQueue.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] px-4 py-8 text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--admin-success-bg)] text-[var(--admin-success)]">
                <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-[var(--admin-text)]">
                All caught up!
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                No overdue or due-today follow-ups right now.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--admin-border)]">
              {attentionQueue.map((lead) => {
                const state = getFollowupState(
                  lead.nextFollowupDate,
                  lead.status,
                );
                const isOverdue = state === "OVERDUE";
                const staffName = lead.assignedToUserId
                  ? userMap.get(lead.assignedToUserId) ?? "Unassigned"
                  : "Unassigned";

                return (
                  <li
                    key={lead.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--admin-text)]">
                          {lead.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isOverdue
                              ? "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]"
                              : "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]"
                          }`}
                        >
                          {state}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--admin-text-muted)]">
                        {lead.destination || "No destination"} ·{" "}
                        {LEAD_STAGE_LABEL[lead.status]} · {staffName}
                      </p>
                      <p className="text-[11px] text-[var(--admin-text-muted)]">
                        Follow-up:{" "}
                        <span className="font-medium text-[var(--admin-text)]">
                          {lead.nextFollowupDate}
                        </span>
                      </p>
                    </div>
                    <Link
                      href={`/crm/leads/${lead.id}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--admin-primary)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)]"
                    >
                      Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity Feed */}
      <Card>
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle id="recent-activity-heading">
            Recent Lead Activity
          </CardTitle>
          <CardDescription>
            Latest 8 actions across your visible leads
          </CardDescription>
          <CardAction>
            <Link
              href="/crm/leads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--admin-primary)] hover:underline"
            >
              All Leads <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardAction>
        </CardHeader>

        <CardContent>
          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] px-4 py-8 text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-[var(--admin-text)]">
                No recent activity yet
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                Updates, notes, and status changes will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--admin-border)]">
              {activities.slice(0, 8).map((act) => (
                <li key={act.id} className="py-3 text-xs first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${ACTIVITY_BADGE_STYLE[act.activityType]}`}
                    >
                      {ACTIVITY_TYPE_LABEL[act.activityType]}
                    </span>
                    <span className="text-[11px] tabular-nums text-[var(--admin-text-muted)]">
                      {act.createdAt}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[var(--admin-text)]">
                    {act.description}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--admin-text-muted)]">
                    By{" "}
                    <strong className="font-semibold text-[var(--admin-text)]">
                      {act.userName}
                    </strong>{" "}
                    ·{" "}
                    <Link
                      href={`/crm/leads/${act.leadId}`}
                      className="font-medium text-[var(--admin-primary)] hover:underline"
                    >
                      View Lead →
                    </Link>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
