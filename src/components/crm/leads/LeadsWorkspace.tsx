"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LEAD_SOURCE_LABEL,
  getFollowupState,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmUserRecord } from "@/data/crm";
import { ManualLeadModal } from "@/components/crm/leads/ManualLeadModal";
import { LeadsToolbar } from "@/components/crm/leads/LeadsToolbar";
import { LeadsFilterBar } from "@/components/crm/leads/LeadsFilterBar";
import { LeadBulkBar, type BulkAction } from "@/components/crm/leads/LeadBulkBar";
import { LeadsTableView } from "@/components/crm/leads/LeadsTableView";
import { LeadsPipelineBoard } from "@/components/crm/leads/LeadsPipelineBoard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface LeadsWorkspaceProps {
  initialLeads: CrmLeadRecord[];
  staffUsers: CrmUserRecord[];
  isAdmin?: boolean;
}

export function LeadsWorkspace({
  initialLeads,
  staffUsers,
  isAdmin = true,
}: LeadsWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [leads, setLeads] = useState<CrmLeadRecord[]>(initialLeads);
  const [viewMode, setViewMode] = useState<"table" | "pipeline">("table");
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get("status") ?? "ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [staffFilter, setStaffFilter] = useState<string>("ALL");
  const [followupFilter, setFollowupFilter] = useState<string>(
    searchParams.get("followup") ?? "ALL",
  );
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const busyRef = useRef(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const mutationStarted = useRef(false);

  // Live refresh on mount to bypass Next.js 16 partialPrefetching cache
  useEffect(() => {
    let active = true;
    fetch("/api/leads", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && !mutationStarted.current && Array.isArray(data?.leads)) {
          setLeads(data.leads);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const staffMap = useMemo(() => new Map(staffUsers.map((u) => [u.id, u.name])), [staffUsers]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "ALL" && lead.status !== statusFilter) return false;
      if (sourceFilter !== "ALL" && lead.source !== sourceFilter) return false;
      if (staffFilter === "UNASSIGNED" && lead.assignedToUserId !== null) return false;
      if (staffFilter !== "ALL" && staffFilter !== "UNASSIGNED" && lead.assignedToUserId !== staffFilter) {
        return false;
      }
      if (followupFilter !== "ALL") {
        const fState = getFollowupState(lead.nextFollowupDate, lead.status);
        if (followupFilter === "PENDING") {
          if (fState === "NONE") return false;
        } else if (fState !== followupFilter) {
          return false;
        }
      }
      const createdDateOnly = lead.createdAt.slice(0, 10);
      if (dateFrom && createdDateOnly < dateFrom) return false;
      if (dateTo && createdDateOnly > dateTo) return false;
      if (
        q &&
        !`${lead.name} ${lead.phone} ${lead.email} ${lead.destination}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [leads, search, statusFilter, sourceFilter, staffFilter, followupFilter, dateFrom, dateTo]);

  // Prune before rendering controls, so widening a filter cannot restore hidden IDs.
  const visibleSelection = new Set(
    filteredLeads.filter((lead) => selected.has(lead.id)).map((lead) => lead.id),
  );
  if (visibleSelection.size !== selected.size) setSelected(visibleSelection);

  const hasFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    sourceFilter !== "ALL" ||
    staffFilter !== "ALL" ||
    followupFilter !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setSourceFilter("ALL");
    setStaffFilter("ALL");
    setFollowupFilter("ALL");
    setDateFrom("");
    setDateTo("");
  };

  const patchLead = async (
    leadId: string,
    body: Record<string, unknown>,
    successMsg: (stoppedDrips: number) => string,
  ) => {
    if (busyRef.current) return;
    mutationStarted.current = true;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data.error ?? "Failed to update lead.");
        return;
      }
      setLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l)));
      setNotice(successMsg(data.stoppedDrips ?? 0));
      router.refresh();
    } catch {
      setNotice("Network error while updating lead.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const applyBulk = async (action: BulkAction) => {
    if (busyRef.current || viewMode !== "table" || !visibleSelection.size || visibleSelection.size > 500) return;
    mutationStarted.current = true;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/leads/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [...visibleSelection], ...action }),
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.error ?? "Could not save the selected leads.");
        return;
      }
      setLeads((previous) => {
        if (action.action === "delete") {
          return previous.filter((lead) => !visibleSelection.has(lead.id));
        }
        return previous.map((lead) => {
          if (!visibleSelection.has(lead.id)) return lead;
          return action.action === "stage"
            ? { ...lead, status: action.status }
            : { ...lead, assignedToUserId: action.assignedToUserId };
        });
      });
      setSelected(new Set());
      const verb = action.action === "delete" ? "Deleted" : "Updated";
      setNotice(data.changed
        ? `${verb} ${data.changed} ${data.changed === 1 ? "lead" : "leads"}.`
        : "The selected leads already have that setting.");
    } catch {
      setNotice("Could not confirm the bulk action. Check your connection and try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const updateStage = (leadId: string, nextStage: LeadStageValue) => {
    void patchLead(leadId, { status: nextStage }, (stopped) =>
      stopped > 0
        ? `Updated lead stage to ${nextStage} (auto-stopped ${stopped} active drip enrollment).`
        : `Updated lead stage to ${nextStage}.`,
    );
  };

  const updateAssignee = (leadId: string, nextStaffId: string) => {
    const assignedToUserId = nextStaffId || null;
    void patchLead(leadId, { assignedToUserId }, () =>
      assignedToUserId
        ? `Assigned lead to ${staffMap.get(assignedToUserId) ?? "staff"}.`
        : "Unassigned lead.",
    );
  };

  const exportCsv = () => {
    const header = [
      "ID",
      "Name",
      "Phone",
      "Email",
      "Destination",
      "Source",
      "Stage",
      "Assigned To",
      "Next Follow-up",
      "Created At",
    ];
    const rows = filteredLeads.map((l) => [
      l.id,
      l.name,
      l.phone,
      l.email,
      l.destination,
      LEAD_SOURCE_LABEL[l.source],
      l.status,
      l.assignedToUserId ? staffMap.get(l.assignedToUserId) ?? "" : "Unassigned",
      l.nextFollowupDate ?? "",
      l.createdAt,
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "crm-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${filteredLeads.length} lead(s) to CSV.`);
  };

  return (
    <div className="space-y-6 bg-white text-black">
      {/* 01 / Header & View Toggle */}
      <fieldset disabled={busy} className="min-w-0">
        <LeadsToolbar
          viewMode={viewMode}
          onViewModeChange={(mode) => {
            if (mode === "pipeline") setSelected(new Set());
            setViewMode(mode);
          }}
          onExportCsv={exportCsv}
          onAddLead={() => setAddLeadOpen(true)}
          filteredCount={filteredLeads.length}
          totalCount={leads.length}
        />
      </fieldset>

      <ManualLeadModal
        open={addLeadOpen}
        onClose={() => setAddLeadOpen(false)}
        staffUsers={staffUsers}
        isAdmin={isAdmin}
      />

      {notice && (
        <div
          role="status"
          className="rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-primary-soft)] px-4 py-3 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]"
        >
          <strong className="font-semibold text-[var(--admin-primary)]">Status:</strong> {notice}
        </div>
      )}

      {/* 02 / Search & Multi-Filter Bar */}
      <fieldset disabled={busy} className="min-w-0">
        <LeadsFilterBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sourceFilter={sourceFilter}
          onSourceFilterChange={setSourceFilter}
          staffFilter={staffFilter}
          onStaffFilterChange={setStaffFilter}
          followupFilter={followupFilter}
          onFollowupFilterChange={setFollowupFilter}
          dateFrom={dateFrom}
          onDateFromChange={setDateFrom}
          dateTo={dateTo}
          onDateToChange={setDateTo}
          staffUsers={staffUsers}
          isAdmin={isAdmin}
          filteredCount={filteredLeads.length}
          totalCount={leads.length}
          hasFilters={hasFilters}
          onResetFilters={resetFilters}
        />
      </fieldset>

      {/* 03 / Table View or 6-Stage Pipeline Board */}
      {filteredLeads.length === 0 ? (
        <Card className="items-center justify-center gap-3 rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-6 py-10 text-center text-sm text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)]">
          <p className="font-semibold text-[var(--admin-text)]">
            No leads match your current filters.
          </p>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Try adjusting your search or filter criteria to see more enquiries.
          </p>
          {hasFilters && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={resetFilters}
              className="mt-1 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3.5 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)]"
            >
              Clear Filters
            </Button>
          )}
        </Card>
      ) : viewMode === "table" ? (
        <LeadsTableView
          leads={filteredLeads}
          staffUsers={staffUsers}
          staffMap={staffMap}
          isAdmin={isAdmin}
          busy={busy}
          onUpdateStage={updateStage}
          selected={visibleSelection}
          onSelect={setSelected}
          onUpdateAssignee={updateAssignee}
        />
      ) : (
        <LeadsPipelineBoard
          leads={filteredLeads}
          staffMap={staffMap}
          busy={busy}
          onUpdateStage={updateStage}
        />
      )}

      {viewMode === "table" && visibleSelection.size > 0 && (
        <LeadBulkBar
          count={visibleSelection.size}
          staffUsers={staffUsers}
          isAdmin={isAdmin}
          busy={busy}
          onClear={() => setSelected(new Set())}
          onApply={applyBulk}
        />
      )}
    </div>
  );
}
