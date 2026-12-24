"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Plus } from "lucide-react";
import {
  LEAD_SOURCES,
  LEAD_STAGES,
  getFollowupState,
} from "@/lib/crmConstants";
import type { CrmActivityRecord, CrmLeadRecord, CrmUserRecord } from "@/data/crm";
import { ManualLeadModal } from "@/components/crm/leads/ManualLeadModal";
import { DashboardKpiGrid } from "@/components/crm/dashboard/DashboardKpiGrid";
import {
  DashboardPipelineAndSources,
  type LeadSourceMetric,
  type PipelineStageMetric,
  type StaffWorkloadMetric,
} from "@/components/crm/dashboard/DashboardPipelineAndSources";
import { DashboardQueues } from "@/components/crm/dashboard/DashboardQueues";

interface CrmDashboardViewProps {
  leads: CrmLeadRecord[];
  activities: CrmActivityRecord[];
  users: CrmUserRecord[];
  isAdmin?: boolean;
  scopeLabel?: string;
}

const ACTIVE_PIPELINE_STAGES = new Set(["CONTACTED", "FOLLOW_UP", "INTERESTED"]);
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function parseLeadDateMs(raw: string): number {
  if (!raw) return 0;
  const isoCandidate = raw.includes("T") ? raw : `${raw.replace(" ", "T")}:00Z`;
  const ms = Date.parse(isoCandidate);
  return Number.isFinite(ms) ? ms : 0;
}

export function CrmDashboardView({
  leads,
  activities,
  users,
  isAdmin = true,
  scopeLabel = "Viewing all agency leads (Admin)",
}: CrmDashboardViewProps) {
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [renderedAtMs] = useState(() => Date.now());

  const {
    activeStaff,
    userMap,
    newLast7Days,
    newCount,
    activePipelineCount,
    convertedCount,
    conversionRate,
    overdueLeads,
    dueTodayLeads,
    unassignedCount,
    attentionQueue,
    stageMetrics,
    sourceMetrics,
    staffWorkload,
  } = useMemo(() => {
    const active = users.filter((u) => u.status === "ACTIVE");
    const usersById = new Map(users.map((u) => [u.id, u.name]));
    const total = leads.length;
    const nowCutoff = renderedAtMs - SEVEN_DAYS_MS;

    let recent7d = 0;
    let newTotal = 0;
    let activePipe = 0;
    let converted = 0;
    let unassigned = 0;
    const overdue: CrmLeadRecord[] = [];
    const dueToday: CrmLeadRecord[] = [];

    for (const lead of leads) {
      if (parseLeadDateMs(lead.createdAt) >= nowCutoff) recent7d++;
      if (lead.status === "NEW") newTotal++;
      if (ACTIVE_PIPELINE_STAGES.has(lead.status)) activePipe++;
      if (lead.status === "CONVERTED") converted++;
      if (!lead.assignedToUserId) unassigned++;

      const followupState = getFollowupState(lead.nextFollowupDate, lead.status);
      if (followupState === "OVERDUE") overdue.push(lead);
      else if (followupState === "TODAY") dueToday.push(lead);
    }

    const stages: PipelineStageMetric[] = LEAD_STAGES.map((stage) => {
      const count = leads.filter((l) => l.status === stage.value).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        value: stage.value,
        label: stage.label,
        description: stage.description,
        count,
        pct,
      };
    });

    const sources: LeadSourceMetric[] = LEAD_SOURCES.map((src) => {
      const count = leads.filter((l) => l.source === src.value).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        value: src.value,
        label: src.label,
        count,
        pct,
      };
    });

    const workload: StaffWorkloadMetric[] = active
      .map((member) => {
        const assignedLeads = leads.filter(
          (l) => l.assignedToUserId === member.id,
        );
        return {
          id: member.id,
          name: member.name,
          role: member.role,
          assignedCount: assignedLeads.length,
          convertedCount: assignedLeads.filter((l) => l.status === "CONVERTED")
            .length,
        };
      })
      .sort((a, b) => b.assignedCount - a.assignedCount);

    return {
      activeStaff: active,
      userMap: usersById,
      newLast7Days: recent7d,
      newCount: newTotal,
      activePipelineCount: activePipe,
      convertedCount: converted,
      conversionRate: total > 0 ? (converted / total) * 100 : 0,
      overdueLeads: overdue,
      dueTodayLeads: dueToday,
      unassignedCount: unassigned,
      attentionQueue: [...overdue, ...dueToday].slice(0, 8),
      stageMetrics: stages,
      sourceMetrics: sources,
      staffWorkload: workload,
    };
  }, [leads, users, renderedAtMs]);

  return (
    <div className="space-y-6 text-[var(--admin-text)]">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--admin-border)] pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-primary)]">
            01 / CRM Dashboard
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Sales &amp; Enquiry Overview
          </h1>
          <span className="inline-block rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--admin-text-muted)]">
            {scopeLabel}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/crm/leads?followup=OVERDUE"
            className={`inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] border px-3.5 py-2 font-semibold transition-colors ${
              overdueLeads.length > 0
                ? "border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)] hover:border-[var(--admin-danger)]"
                : "border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)] hover:border-[var(--admin-primary)]"
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            View Overdue ({overdueLeads.length})
          </Link>
          <button
            type="button"
            onClick={() => setAddLeadOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Manual Lead
          </button>
        </div>
      </div>

      <ManualLeadModal
        open={addLeadOpen}
        onClose={() => setAddLeadOpen(false)}
        staffUsers={activeStaff}
        isAdmin={isAdmin}
      />

      {/* 6 Primary KPI Cards */}
      <DashboardKpiGrid
        totalLeads={leads.length}
        newLast7Days={newLast7Days}
        newCount={newCount}
        activePipelineCount={activePipelineCount}
        convertedCount={convertedCount}
        conversionRate={conversionRate}
        overdueCount={overdueLeads.length}
        unassignedCount={unassignedCount}
        dueTodayCount={dueTodayLeads.length}
        isAdmin={isAdmin}
      />

      {/* 6-Stage Pipeline + Lead Sources + Admin Staff Workload */}
      <DashboardPipelineAndSources
        stages={stageMetrics}
        sources={sourceMetrics}
        staffWorkload={staffWorkload}
        totalLeads={leads.length}
        isAdmin={isAdmin}
      />

      {/* Follow-up Attention Queue + Recent Activity Feed */}
      <DashboardQueues
        attentionQueue={attentionQueue}
        activities={activities}
        userMap={userMap}
      />
    </div>
  );
}
