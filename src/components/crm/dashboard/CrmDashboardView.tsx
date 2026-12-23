"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ACTIVITY_TYPE_LABEL,
  LEAD_STAGES,
  LEAD_STAGE_LABEL,
  getFollowupState,
} from "@/lib/crmConstants";
import type { CrmActivityRecord, CrmLeadRecord, CrmUserRecord } from "@/data/crm";
import { ManualLeadModal } from "@/components/crm/leads/ManualLeadModal";

interface CrmDashboardViewProps {
  leads: CrmLeadRecord[];
  activities: CrmActivityRecord[];
  users: CrmUserRecord[];
  isAdmin?: boolean;
  scopeLabel?: string;
}

export function CrmDashboardView({
  leads,
  activities,
  users,
  isAdmin = true,
  scopeLabel = "Viewing all agency leads (Admin)",
}: CrmDashboardViewProps) {
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const activeStaff = users.filter((u) => u.status === "ACTIVE");
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const stageCounts = LEAD_STAGES.map((stage) => ({
    ...stage,
    count: leads.filter((l) => l.status === stage.value).length,
  }));

  const overdueLeads = leads.filter(
    (l) => getFollowupState(l.nextFollowupDate, l.status) === "OVERDUE",
  );
  const dueTodayLeads = leads.filter(
    (l) => getFollowupState(l.nextFollowupDate, l.status) === "TODAY",
  );
  const pendingFollowups = leads.filter((l) => {
    const state = getFollowupState(l.nextFollowupDate, l.status);
    return state === "OVERDUE" || state === "TODAY" || state === "UPCOMING";
  });

  const attentionQueue = [...overdueLeads, ...dueTodayLeads].slice(0, 8);
  const newCount = leads.filter((l) => l.status === "NEW").length;
  const convertedCount = leads.filter((l) => l.status === "CONVERTED").length;

  return (
    <div className="space-y-8 bg-white text-black">
      {/* 01 / Header & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">01 / CRM Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold">Sales &amp; Enquiry Overview</h1>
          <p className="mt-1 text-xs">{scopeLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href="/crm/leads?followup=OVERDUE" className="border border-black px-3 py-2">
            View Overdue ({overdueLeads.length})
          </Link>
          <button
            type="button"
            onClick={() => setAddLeadOpen(true)}
            className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 font-bold text-white transition-colors hover:bg-[var(--admin-primary-hover)]"
          >
            + Add Manual Lead
          </button>
        </div>
      </div>

      <ManualLeadModal
        open={addLeadOpen}
        onClose={() => setAddLeadOpen(false)}
        staffUsers={activeStaff}
        isAdmin={isAdmin}
      />

      {/* 02 / Primary KPI Strip */}
      <section aria-labelledby="kpi-heading" className="space-y-3">
        <h2 id="kpi-heading" className="text-sm font-bold uppercase tracking-wider">
          Key Metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Link href="/crm/leads" className="border border-black p-4 hover:underline">
            <p className="text-xs uppercase">Total Leads</p>
            <p className="mt-2 text-3xl font-bold">{leads.length}</p>
          </Link>
          <Link href="/crm/leads?status=NEW" className="border border-black p-4 hover:underline">
            <p className="text-xs uppercase">New Enquiries</p>
            <p className="mt-2 text-3xl font-bold">{newCount}</p>
          </Link>
          <Link href="/crm/leads?followup=PENDING" className="border border-black p-4 hover:underline">
            <p className="text-xs uppercase">Pending Follow-ups</p>
            <p className="mt-2 text-3xl font-bold">{pendingFollowups.length}</p>
          </Link>
          <Link href="/crm/leads?followup=OVERDUE" className="border border-black p-4 hover:underline">
            <p className="text-xs uppercase">Overdue Follow-ups</p>
            <p className="mt-2 text-3xl font-bold">{overdueLeads.length}</p>
          </Link>
          <Link href="/crm/leads?status=CONVERTED" className="border border-black p-4 hover:underline">
            <p className="text-xs uppercase">Converted</p>
            <p className="mt-2 text-3xl font-bold">{convertedCount}</p>
          </Link>
        </div>
      </section>

      {/* 03 / 6-Stage Sales Pipeline Breakdown */}
      <section aria-labelledby="pipeline-summary-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="pipeline-summary-heading" className="text-sm font-bold uppercase tracking-wider">
            Sales Pipeline Breakdown (6 Stages)
          </h2>
          <Link href="/crm/leads" className="text-xs underline">
            Open Full Pipeline →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {stageCounts.map((stage, idx) => (
            <Link
              key={stage.value}
              href={`/crm/leads?status=${stage.value}`}
              className="border border-black p-4 hover:underline"
            >
              <p className="text-[11px] uppercase">
                0{idx + 1} / {stage.label}
              </p>
              <p className="mt-2 text-2xl font-bold">{stage.count}</p>
              <p className="mt-1 text-[11px]">{stage.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 04 & 05 / Follow-up Attention Queue + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="followup-queue-heading" className="border border-black p-5">
          <div className="mb-4 flex items-center justify-between border-b border-black pb-2">
            <h2 id="followup-queue-heading" className="text-sm font-bold uppercase tracking-wider">
              Follow-up Attention Queue ({attentionQueue.length})
            </h2>
            <Link href="/crm/leads?followup=OVERDUE" className="text-xs underline">
              View All →
            </Link>
          </div>

          {attentionQueue.length === 0 ? (
            <p className="text-xs">No overdue or due-today follow-ups.</p>
          ) : (
            <ul className="divide-y divide-black">
              {attentionQueue.map((lead) => {
                const state = getFollowupState(lead.nextFollowupDate, lead.status);
                const staffName = lead.assignedToUserId
                  ? userMap.get(lead.assignedToUserId) ?? "Unassigned"
                  : "Unassigned";
                return (
                  <li key={lead.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                    <div>
                      <p className="font-bold">
                        {lead.name}{" "}
                        <span className="ml-1 border border-black px-1.5 py-0.5 text-[10px]">
                          {state}
                        </span>
                      </p>
                      <p className="mt-0.5">
                        {lead.destination || "No destination"} · {LEAD_STAGE_LABEL[lead.status]} ·{" "}
                        {staffName}
                      </p>
                      <p className="mt-0.5">Follow-up Date: {lead.nextFollowupDate}</p>
                    </div>
                    <Link href={`/crm/leads/${lead.id}`} className="border border-black px-2.5 py-1 font-bold">
                      Open →
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-activity-heading" className="border border-black p-5">
          <div className="mb-4 flex items-center justify-between border-b border-black pb-2">
            <h2 id="recent-activity-heading" className="text-sm font-bold uppercase tracking-wider">
              Recent Lead Activity
            </h2>
            <Link href="/crm/leads" className="text-xs underline">
              All Leads →
            </Link>
          </div>

          {activities.length === 0 ? (
            <p className="text-xs">No recent activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-black">
              {activities.slice(0, 8).map((act) => (
                <li key={act.id} className="py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="border border-black px-1.5 py-0.5 font-bold">
                      {ACTIVITY_TYPE_LABEL[act.activityType]}
                    </span>
                    <span>{act.createdAt}</span>
                  </div>
                  <p className="mt-1">{act.description}</p>
                  <p className="mt-1">
                    By <strong>{act.userName}</strong> ·{" "}
                    <Link href={`/crm/leads/${act.leadId}`} className="underline">
                      View Lead →
                    </Link>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
