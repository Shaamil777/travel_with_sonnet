"use client";

import Link from "next/link";
import {
  LEAD_STAGES,
  getFollowupState,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface LeadsPipelineBoardProps {
  leads: CrmLeadRecord[];
  staffMap: Map<string, string>;
  busy: boolean;
  onUpdateStage: (leadId: string, nextStage: LeadStageValue) => void;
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

const STAGE_HEADER_CLASSES: Record<LeadStageValue, string> = {
  NEW: "border-[var(--admin-primary)]/20 bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]",
  CONTACTED:
    "border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-sidebar-bg)]",
  FOLLOW_UP:
    "border-[var(--admin-accent)]/40 bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
  INTERESTED:
    "border-[var(--admin-primary)]/30 bg-[var(--admin-surface)] text-[var(--admin-primary)]",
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

export function LeadsPipelineBoard({
  leads,
  staffMap,
  busy,
  onUpdateStage,
}: LeadsPipelineBoardProps) {
  const stageOptions = LEAD_STAGES.map((s) => ({ value: s.value, label: s.label }));

  return (
    <div className="min-w-0 max-w-full">
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-6 lg:gap-2.5 lg:overflow-visible lg:pb-0 xl:gap-3">
        {LEAD_STAGES.map((stage) => {
          const stageLeads = leads.filter((l) => l.status === stage.value);

          return (
            <section
              key={stage.value}
              aria-label={`${stage.label} stage`}
              className="flex min-w-[270px] shrink-0 snap-start flex-col overflow-visible rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)]/60 lg:min-w-0 lg:shrink"
            >
              <div
                className={`flex items-center justify-between gap-2 rounded-t-[var(--admin-radius-md)] border-b px-3 py-2.5 text-xs font-semibold ${STAGE_HEADER_CLASSES[stage.value]}`}
              >
                <span className="min-w-0 truncate">{stage.label}</span>
                <Badge
                  variant="outline"
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STAGE_BADGE_CLASSES[stage.value]}`}
                >
                  {stageLeads.length}
                </Badge>
              </div>

              <div className="flex flex-1 flex-col gap-2.5 overflow-visible p-2.5 lg:p-2">
                {stageLeads.length === 0 ? (
                  <div className="rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] px-3 py-6 text-center text-[11px] text-[var(--admin-text-muted)]">
                    No leads in {stage.label.toLowerCase()}
                  </div>
                ) : (
                  stageLeads.map((lead) => {
                    const fState = getFollowupState(lead.nextFollowupDate, lead.status);
                    const assignedName = lead.assignedToUserId
                      ? staffMap.get(lead.assignedToUserId) ?? "Unassigned"
                      : "Unassigned";

                    return (
                      <Card
                        key={lead.id}
                        className="min-w-0 gap-2.5 overflow-visible rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-shadow hover:shadow-md lg:p-2.5"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-start justify-between gap-1.5">
                            <p className="min-w-0 flex-1 font-semibold leading-snug text-[var(--admin-text)] break-words">
                              {lead.name}
                            </p>
                            {(fState === "OVERDUE" || fState === "TODAY") && (
                              <Badge
                                variant="outline"
                                className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${FOLLOWUP_BADGE_CLASSES[fState]}`}
                              >
                                {fState}
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] leading-snug text-[var(--admin-text-muted)] break-words">
                            {lead.destination || "No destination"}
                          </p>
                          <p className="text-[11px] text-[var(--admin-text-muted)] break-words">
                            {lead.phone}
                          </p>
                          {lead.isOptedOut && (
                            <Badge
                              variant="outline"
                              className="rounded-full border-[var(--admin-danger)]/30 bg-[var(--admin-danger-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--admin-danger)]"
                            >
                              WA Opted Out
                            </Badge>
                          )}
                        </div>

                        <div className="min-w-0 space-y-1 text-[11px] text-[var(--admin-text-muted)]">
                          {lead.nextFollowupDate && (
                            <p className="break-words">
                              Follow-up:{" "}
                              <span className="font-medium text-[var(--admin-text)]">
                                {lead.nextFollowupDate}
                              </span>
                            </p>
                          )}
                          <p className="break-words">
                            Staff:{" "}
                            <span className="font-medium text-[var(--admin-text)]">
                              {assignedName}
                            </span>
                          </p>
                        </div>

                        <div className="flex min-w-0 flex-col gap-2 border-t border-[var(--admin-border)] pt-2">
                          <AdminSelect
                            ariaLabel={`Move ${lead.name} stage`}
                            compact
                            disabled={busy}
                            value={lead.status}
                            onChange={(v) => onUpdateStage(lead.id, v as LeadStageValue)}
                            options={stageOptions}
                            className="w-full min-w-0"
                          />
                          <Button
                            asChild
                            size="xs"
                            variant="secondary"
                            className="w-full justify-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-1 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)]"
                          >
                            <Link href={`/crm/leads/${lead.id}`}>Open →</Link>
                          </Button>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
