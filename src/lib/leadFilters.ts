import type { CrmLeadRecord } from "@/data/crm";
import { getFollowupState } from "@/lib/crmConstants";

export interface LeadFilters {
  search?: string;
  stage?: string;
  source?: string;
  assignedToId?: string;
  from?: string;
  to?: string;
  followup?: string;
}

export function activeLeadFilters(filters: LeadFilters): LeadFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([key, value]) =>
      value && (key === "search" || value !== "ALL"),
    ),
  );
}

export function filterLeads<T extends CrmLeadRecord>(leads: T[], filters: LeadFilters): T[] {
  const { search, stage, source, assignedToId, from, to, followup } = activeLeadFilters(filters);
  const query = search?.trim().toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  return leads.filter((lead) => {
    if (stage && lead.status !== stage) return false;
    if (source && lead.source !== source) return false;
    if (assignedToId) {
      const assignee = assignedToId === "UNASSIGNED" ? null : assignedToId;
      if (lead.assignedToUserId !== assignee) return false;
    }
    if (followup) {
      const state = getFollowupState(lead.nextFollowupDate, lead.status, today);
      if (followup === "PENDING" ? state === "NONE" : state !== followup) return false;
    }
    const created = lead.createdAt.slice(0, 10);
    if (from && created < from) return false;
    if (to && created > to) return false;
    return !query ||
      `${lead.name} ${lead.phone} ${lead.email} ${lead.destination}`.toLowerCase().includes(query);
  });
}
