"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LEAD_SOURCES,
  LEAD_SOURCE_LABEL,
  LEAD_STAGES,
  getFollowupState,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmUserRecord } from "@/data/crm";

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

  // Live refresh on mount to bypass Next.js 16 partialPrefetching cache
  useEffect(() => {
    let active = true;
    fetch("/api/leads", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.leads)) {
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">02 / Leads &amp; Sales Pipeline</p>
          <h1 className="mt-1 text-2xl font-bold">Customer Enquiries</h1>
          <p className="mt-1 text-xs">
            Track website and manual enquiries across all six sales stages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`border border-black px-3 py-2 ${viewMode === "table" ? "font-bold underline" : ""}`}
          >
            Table View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("pipeline")}
            className={`border border-black px-3 py-2 ${viewMode === "pipeline" ? "font-bold underline" : ""}`}
          >
            Pipeline Board
          </button>
          <button type="button" onClick={exportCsv} className="border border-black px-3 py-2">
            Export CSV
          </button>
          <Link href="/crm/leads/new" className="border border-black px-4 py-2 font-bold">
            + Add Manual Lead
          </Link>
        </div>
      </div>

      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* 02 / Search & Multi-Filter Bar */}
      <div className="space-y-3 border border-black p-4">
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
          <input
            type="text"
            aria-label="Search leads"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, destination..."
            className="border border-black bg-white px-3 py-2 text-xs text-black md:col-span-2"
          />
          <select
            aria-label="Filter by stage"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-black bg-white px-2 py-2 text-xs text-black"
          >
            <option value="ALL">All Stages</option>
            {LEAD_STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="border border-black bg-white px-2 py-2 text-xs text-black"
          >
            <option value="ALL">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {isAdmin && (
            <select
              aria-label="Filter by staff"
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="border border-black bg-white px-2 py-2 text-xs text-black"
            >
              <option value="ALL">All Staff</option>
              <option value="UNASSIGNED">Unassigned</option>
              {staffUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Filter by follow-up"
            value={followupFilter}
            onChange={(e) => setFollowupFilter(e.target.value)}
            className="border border-black bg-white px-2 py-2 text-xs text-black"
          >
            <option value="ALL">All Follow-ups</option>
            <option value="OVERDUE">Overdue</option>
            <option value="TODAY">Due Today</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="PENDING">Any Pending</option>
            <option value="NONE">No Follow-up</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1">
              <span>From:</span>
              <input
                type="date"
                aria-label="Created from date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border border-black bg-white px-2 py-1 text-xs"
              />
            </label>
            <label className="flex items-center gap-1">
              <span>To:</span>
              <input
                type="date"
                aria-label="Created to date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border border-black bg-white px-2 py-1 text-xs"
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Showing <strong>{filteredLeads.length}</strong> of {leads.length} leads
            </span>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="border border-black px-2 py-0.5 underline">
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 03 / Table View or 6-Stage Pipeline Board */}
      {filteredLeads.length === 0 ? (
        <div className="border border-black p-8 text-center text-sm">
          <p className="font-bold">No leads match your current filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 border border-black px-3 py-1.5 text-xs font-bold"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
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
              {filteredLeads.map((lead) => {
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
                      <select
                        aria-label={`Stage for ${lead.name}`}
                        disabled={busy}
                        value={lead.status}
                        onChange={(e) => updateStage(lead.id, e.target.value as LeadStageValue)}
                        className="border border-black bg-white px-2 py-1 text-xs disabled:opacity-40"
                      >
                        {LEAD_STAGES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      {isAdmin ? (
                        <select
                          aria-label={`Assign staff for ${lead.name}`}
                          disabled={busy}
                          value={lead.assignedToUserId ?? ""}
                          onChange={(e) => updateAssignee(lead.id, e.target.value)}
                          className="border border-black bg-white px-2 py-1 text-xs disabled:opacity-40"
                        >
                          <option value="">Unassigned</option>
                          {staffUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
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
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          {LEAD_STAGES.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.status === stage.value);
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
                            <select
                              aria-label={`Move ${lead.name} stage`}
                              disabled={busy}
                              value={lead.status}
                              onChange={(e) =>
                                updateStage(lead.id, e.target.value as LeadStageValue)
                              }
                              className="w-28 border border-black bg-white px-1 py-0.5 text-[11px] disabled:opacity-40"
                            >
                              {LEAD_STAGES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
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
      )}
    </div>
  );
}
