"use client";

import Link from "next/link";
import {
  LEAD_SOURCE_LABEL,
  LEAD_STAGES,
  getFollowupState,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmUserRecord } from "@/data/crm";
import { AdminSelect } from "@/components/admin/AdminSelect";

export interface LeadsTableViewProps {
  leads: CrmLeadRecord[];
  staffUsers: CrmUserRecord[];
  staffMap: Map<string, string>;
  isAdmin: boolean;
  busy: boolean;
  onUpdateStage: (leadId: string, nextStage: LeadStageValue) => void;
  onUpdateAssignee: (leadId: string, nextStaffId: string) => void;
}

export function LeadsTableView({
  leads,
  staffUsers,
  staffMap,
  isAdmin,
  busy,
  onUpdateStage,
  onUpdateAssignee,
}: LeadsTableViewProps) {
  return (
    <div className="overflow-x-auto border border-black">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-black">
            <th className="p-3 font-bold">Customer</th>
            <th className="p-3 font-bold">Trip Interest</th>
            <th className="p-3 font-bold">Source</th>
            <th className="p-3 font-bold">Stage</th>
            <th className="p-3 font-bold">Assigned To</th>
            <th className="p-3 font-bold">Next Follow-up</th>
            <th className="p-3 font-bold">Created</th>
            <th className="p-3 font-bold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => {
            const fState = getFollowupState(lead.nextFollowupDate, lead.status);
            return (
              <tr key={lead.id} className="border-b border-black last:border-b-0">
                <td className="p-3">
                  <p className="font-bold">{lead.name}</p>
                  <p>{lead.phone}</p>
                  <p>{lead.email}</p>
                  {lead.isOptedOut && (
                    <span className="mt-1 inline-block border border-black px-1 py-0.5 text-[10px]">
                      WA OPTED OUT
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <p className="font-bold">{lead.destination || "—"}</p>
                  <p>{lead.travelDates || "Dates flexible"}</p>
                  {lead.numTravelers && <p>Group: {lead.numTravelers}</p>}
                </td>
                <td className="p-3">{LEAD_SOURCE_LABEL[lead.source]}</td>
                <td className="p-3">
                  <AdminSelect
                    ariaLabel={`Stage for ${lead.name}`}
                    compact
                    disabled={busy}
                    value={lead.status}
                    onChange={(v) => onUpdateStage(lead.id, v as LeadStageValue)}
                    options={LEAD_STAGES.map((s) => ({ value: s.value, label: s.label }))}
                    className="w-32"
                  />
                </td>
                <td className="p-3">
                  {isAdmin ? (
                    <AdminSelect
                      ariaLabel={`Assign staff for ${lead.name}`}
                      compact
                      disabled={busy}
                      value={lead.assignedToUserId ?? ""}
                      onChange={(v) => onUpdateAssignee(lead.id, v)}
                      options={[
                        { value: "", label: "Unassigned" },
                        ...staffUsers.map((u) => ({ value: u.id, label: u.name })),
                      ]}
                      className="w-36"
                    />
                  ) : (
                    <span>
                      {lead.assignedToUserId
                        ? staffMap.get(lead.assignedToUserId) ?? "Unassigned"
                        : "Unassigned"}
                    </span>
                  )}
                </td>
                <td className="p-3">
                  {lead.nextFollowupDate ? (
                    <div>
                      <p>{lead.nextFollowupDate}</p>
                      {(fState === "OVERDUE" || fState === "TODAY") && (
                        <span className="mt-1 inline-block border border-black px-1 py-0.5 text-[10px] font-bold">
                          {fState}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span>—</span>
                  )}
                </td>
                <td className="p-3">{lead.createdAt}</td>
                <td className="p-3">
                  <Link
                    href={`/crm/leads/${lead.id}`}
                    className="inline-block border border-black px-2.5 py-1 font-bold"
                  >
                    Open →
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
