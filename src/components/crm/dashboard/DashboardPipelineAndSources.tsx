"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LeadSourceValue, LeadStageValue } from "@/lib/crmConstants";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface PipelineStageMetric {
  value: LeadStageValue;
  label: string;
  description: string;
  count: number;
  pct: number;
}

export interface LeadSourceMetric {
  value: LeadSourceValue;
  label: string;
  count: number;
  pct: number;
}

export interface StaffWorkloadMetric {
  id: string;
  name: string;
  role: "ADMIN" | "STAFF";
  assignedCount: number;
  convertedCount: number;
}

interface DashboardPipelineAndSourcesProps {
  stages: PipelineStageMetric[];
  sources: LeadSourceMetric[];
  staffWorkload: StaffWorkloadMetric[];
  totalLeads: number;
  isAdmin: boolean;
}

const STAGE_BAR_COLOR: Record<LeadStageValue, string> = {
  NEW: "bg-[var(--admin-primary)]",
  CONTACTED: "bg-[#784ab3]",
  FOLLOW_UP: "bg-[var(--admin-accent)]",
  INTERESTED: "bg-[#b07d00]",
  CONVERTED: "bg-[var(--admin-success)]",
  LOST: "bg-[var(--admin-danger)]",
};

const STAGE_DOT_COLOR: Record<LeadStageValue, string> = {
  NEW: "bg-[var(--admin-primary)]",
  CONTACTED: "bg-[#784ab3]",
  FOLLOW_UP: "bg-[var(--admin-accent)]",
  INTERESTED: "bg-[#b07d00]",
  CONVERTED: "bg-[var(--admin-success)]",
  LOST: "bg-[var(--admin-danger)]",
};

const SOURCE_BAR_COLOR: Record<LeadSourceValue, string> = {
  WEB_FORM: "bg-[var(--admin-primary)]",
  PHONE_CALL: "bg-[#784ab3]",
  WALK_IN: "bg-[var(--admin-accent)]",
  REFERRAL: "bg-[var(--admin-success)]",
  SOCIAL_MEDIA: "bg-[#8d5cc9]",
  OTHER: "bg-[#9e94ad]",
};

export function DashboardPipelineAndSources({
  stages,
  sources,
  staffWorkload,
  totalLeads,
  isAdmin,
}: DashboardPipelineAndSourcesProps) {
  const maxAssigned = Math.max(
    1,
    ...staffWorkload.map((member) => member.assignedCount),
  );

  return (
    <section
      aria-labelledby="pipeline-summary-heading"
      className={`grid gap-5 ${isAdmin ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
    >
      {/* 6-Stage Sales Pipeline Card */}
      <Card>
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle id="pipeline-summary-heading">
            Sales Pipeline Breakdown
          </CardTitle>
          <CardDescription>
            Distribution across all 6 stages ({totalLeads} total)
          </CardDescription>
          <CardAction>
            <Link
              href="/crm/leads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--admin-primary)] hover:underline"
            >
              Pipeline <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3.5">
          {stages.map((stage) => (
            <Link
              key={stage.value}
              href={`/crm/leads?status=${stage.value}`}
              className="group block space-y-1.5 rounded-[var(--admin-radius-sm)] p-1 transition-colors hover:bg-[var(--admin-bg)]"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-[var(--admin-text)] group-hover:text-[var(--admin-primary)]">
                  <span
                    className={`h-2 w-2 rounded-full ${STAGE_DOT_COLOR[stage.value]}`}
                    aria-hidden="true"
                  />
                  {stage.label}
                </span>
                <span className="tabular-nums text-[var(--admin-text-muted)]">
                  <strong className="text-[var(--admin-text)]">
                    {stage.count}
                  </strong>{" "}
                  ({stage.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${STAGE_BAR_COLOR[stage.value]}`}
                  style={{ width: `${Math.min(100, Math.max(0, stage.pct))}%` }}
                />
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* Lead Sources Breakdown Card */}
      <Card>
        <CardHeader className="border-b border-[var(--admin-border)]">
          <CardTitle>Lead Sources Breakdown</CardTitle>
          <CardDescription>Where customer enquiries come from</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3.5">
          {sources.map((src) => (
            <div key={src.value} className="space-y-1.5 p-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--admin-text)]">
                  {src.label}
                </span>
                <span className="tabular-nums text-[var(--admin-text-muted)]">
                  <strong className="text-[var(--admin-text)]">
                    {src.count}
                  </strong>{" "}
                  ({src.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${SOURCE_BAR_COLOR[src.value]}`}
                  style={{ width: `${Math.min(100, Math.max(0, src.pct))}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Staff Workload Summary Card (Admin Only) */}
      {isAdmin && (
        <Card>
          <CardHeader className="border-b border-[var(--admin-border)]">
            <CardTitle>Staff Workload Summary</CardTitle>
            <CardDescription>
              Assigned &amp; converted leads per active member
            </CardDescription>
            <CardAction>
              <Link
                href="/crm/users"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--admin-primary)] hover:underline"
              >
                Manage <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {staffWorkload.length === 0 ? (
              <div className="rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] p-6 text-center text-xs text-[var(--admin-text-muted)]">
                No active staff members found.
              </div>
            ) : (
              staffWorkload.map((member) => {
                const barWidth = Math.round(
                  (member.assignedCount / maxAssigned) * 100,
                );
                return (
                  <div key={member.id} className="space-y-1.5 p-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-semibold text-[var(--admin-text)]">
                          {member.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            member.role === "ADMIN"
                              ? "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]"
                              : "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]"
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>
                      <span className="shrink-0 tabular-nums text-[11px] text-[var(--admin-text-muted)]">
                        <strong className="text-[var(--admin-text)]">
                          {member.assignedCount}
                        </strong>{" "}
                        assigned ·{" "}
                        <strong className="text-[var(--admin-success)]">
                          {member.convertedCount}
                        </strong>{" "}
                        won
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                      <div
                        className="h-full rounded-full bg-[var(--admin-primary)] transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
