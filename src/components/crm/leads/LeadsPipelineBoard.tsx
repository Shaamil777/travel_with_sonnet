"use client";

import Link from "next/link";
import {
  LEAD_STAGES,
  getFollowupState,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";

export interface LeadsPipelineBoardProps {
  leads: CrmLeadRecord[];
  staffMap: Map<string, string>;
  busy: boolean;
  onUpdateStage: (leadId: string, nextStage: LeadStageValue) => void;
}

export function LeadsPipelineBoard({
  leads,
  staffMap,
  busy,
  onUpdateStage,
}: LeadsPipelineBoardProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
      {LEAD_STAGES.map((stage) => {
        const stageLeads = leads.filter((l) => l.status === stage.value);
        return (
          <div key={stage.value} className="flex flex-col border border-black">
            <div className="flex items-center justify-between border-b border-black p-3 text-xs font-bold">
              <span>{stage.label}</span>
              <span>({stageLeads.length})</span>
            </div>
            <div className="flex-1 space-y-3 p-3">
              {stageLeads.length === 0 ? (
                <p className="text-[11px]">No leads</p>
              ) : (
                stageLeads.map((lead) => {
                  const fState = getFollowupState(lead.nextFollowupDate, lead.status);
                  return (
                    <article key={lead.id} className="space-y-2 border border-black p-3 text-xs">
                      <div>
                        <p className="font-bold">{lead.name}</p>
                        <p className="text-[11px]">{lead.destination || "No destination"}</p>
                        <p className="text-[11px]">{lead.phone}</p>
                      </div>
                      {lead.nextFollowupDate && (
                        <p className="text-[11px]">
                          Follow-up: {lead.nextFollowupDate}{" "}
                          {(fState === "OVERDUE" || fState === "TODAY") && (
                            <strong className="border border-black px-1">{fState}</strong>
                          )}
                        </p>
                      )}
                      <p className="text-[11px]">
                        Staff:{" "}
                        {lead.assignedToUserId
                          ? staffMap.get(lead.assignedToUserId) ?? "Unassigned"
                          : "Unassigned"}
                      </p>
                      <div className="flex items-center justify-between gap-1 border-t border-black pt-2">
                        <AdminSelect
                          ariaLabel={`Move ${lead.name} stage`}
                          compact
                          disabled={busy}
                          value={lead.status}
                          onChange={(v) => onUpdateStage(lead.id, v as LeadStageValue)}
                          options={LEAD_STAGES.map((s) => ({ value: s.value, label: s.label }))}
                          className="w-28"
                        />
                        <Link href={`/crm/leads/${lead.id}`} className="underline font-bold">
                          Open
                        </Link>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
