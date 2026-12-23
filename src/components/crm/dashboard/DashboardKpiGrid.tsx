"use client";

import Link from "next/link";
import {
  Activity,
  AlertCircle,
  CalendarClock,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export interface DashboardKpiGridProps {
  totalLeads: number;
  newLast7Days: number;
  newCount: number;
  activePipelineCount: number;
  convertedCount: number;
  conversionRate: number;
  overdueCount: number;
  unassignedCount: number;
  dueTodayCount: number;
  isAdmin: boolean;
}

export function DashboardKpiGrid({
  totalLeads,
  newLast7Days,
  newCount,
  activePipelineCount,
  convertedCount,
  conversionRate,
  overdueCount,
  unassignedCount,
  dueTodayCount,
  isAdmin,
}: DashboardKpiGridProps) {
  const hasOverdue = overdueCount > 0;
  const hasUnassigned = unassignedCount > 0;

  return (
    <section aria-labelledby="kpi-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2
          id="kpi-heading"
          className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]"
        >
          Key Metrics
        </h2>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* 1. Total Leads */}
        <Link href="/crm/leads" className="group block focus:outline-none">
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Total Leads
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {totalLeads}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                  <span className="font-semibold text-[var(--admin-primary)]">
                    +{newLast7Days}
                  </span>{" "}
                  in last 7 days
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 2. New Enquiries */}
        <Link href="/crm/leads?status=NEW" className="group block focus:outline-none">
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  New Enquiries
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--admin-info-bg)] text-[var(--admin-info)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {newCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                  In NEW stage
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 3. Active Pipeline */}
        <Link href="/crm/leads" className="group block focus:outline-none">
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Active Pipeline
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]">
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {activePipelineCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                  In progress stages
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 4. Conversion Rate */}
        <Link
          href="/crm/leads?status=CONVERTED"
          className="group block focus:outline-none"
        >
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-success)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Conversion Rate
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--admin-success-bg)] text-[var(--admin-success)]">
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-success)]">
                  {conversionRate.toFixed(1)}%
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                  {convertedCount} converted
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 5. Overdue Follow-ups */}
        <Link
          href="/crm/leads?followup=OVERDUE"
          className="group block focus:outline-none"
        >
          <Card
            size="sm"
            className={`h-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)] ${
              hasOverdue
                ? "border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)]/55 group-hover:border-[var(--admin-danger)]"
                : "group-hover:border-[var(--admin-primary)]"
            }`}
          >
            <CardContent className="flex h-full flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-semibold uppercase tracking-wide ${
                    hasOverdue
                      ? "text-[var(--admin-danger)]"
                      : "text-[var(--admin-text-muted)]"
                  }`}
                >
                  Overdue
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-md ${
                    hasOverdue
                      ? "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]"
                      : "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]"
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p
                  className={`text-2xl font-bold tracking-tight ${
                    hasOverdue
                      ? "text-[var(--admin-danger)]"
                      : "text-[var(--admin-text)]"
                  }`}
                >
                  {overdueCount}
                </p>
                <p
                  className={`mt-0.5 text-[11px] ${
                    hasOverdue
                      ? "text-[var(--admin-danger)]/90"
                      : "text-[var(--admin-text-muted)]"
                  }`}
                >
                  {hasOverdue ? "Needs urgent follow-up" : "All caught up"}
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 6. Unassigned Leads (Admin) / Due Today (Staff) */}
        {isAdmin ? (
          <Link
            href="/crm/leads?assigned=UNASSIGNED"
            className="group block focus:outline-none"
          >
            <Card
              size="sm"
              className={`h-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)] ${
                hasUnassigned
                  ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]/60 group-hover:border-[var(--admin-accent-text)]"
                  : "group-hover:border-[var(--admin-primary)]"
              }`}
            >
              <CardContent className="flex h-full flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${
                      hasUnassigned
                        ? "text-[var(--admin-accent-text)]"
                        : "text-[var(--admin-text-muted)]"
                    }`}
                  >
                    Unassigned
                  </span>
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-md ${
                      hasUnassigned
                        ? "bg-[var(--admin-accent)]/30 text-[var(--admin-accent-text)]"
                        : "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]"
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <p
                    className={`text-2xl font-bold tracking-tight ${
                      hasUnassigned
                        ? "text-[var(--admin-accent-text)]"
                        : "text-[var(--admin-text)]"
                    }`}
                  >
                    {unassignedCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                    {hasUnassigned ? "Awaiting assignment" : "All assigned"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ) : (
          <Link
            href="/crm/leads?followup=TODAY"
            className="group block focus:outline-none"
          >
            <Card
              size="sm"
              className={`h-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-[var(--admin-primary)] ${
                dueTodayCount > 0
                  ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]/60 group-hover:border-[var(--admin-accent-text)]"
                  : "group-hover:border-[var(--admin-primary)]"
              }`}
            >
              <CardContent className="flex h-full flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-accent-text)]">
                    Due Today
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                    {dueTodayCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                    Scheduled for today
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        )}
      </div>
    </section>
  );
}
