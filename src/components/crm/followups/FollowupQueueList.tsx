"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CrmUserRole, LeadStageValue, MessageStatusValue } from "@/lib/crmConstants";
import type { FollowupLead } from "./FollowupsWorkspace";

type Filter = "OVERDUE" | "TODAY" | "UPCOMING" | "ALL";
const stageLabels: Record<LeadStageValue, string> = { NEW: "New", CONTACTED: "Contacted", FOLLOW_UP: "Follow-up", INTERESTED: "Interested", CONVERTED: "Converted", LOST: "Lost" };

export function FollowupQueueList({ leads: initialLeads, role, templateName, onRefresh }: { leads: FollowupLead[]; role: CrmUserRole; templateName: string; onRefresh: (leads: FollowupLead[]) => void }) {
  const [leads, setLeads] = useState(initialLeads);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const visible = useMemo(() => leads.filter((lead) => {
    if (!lead.nextFollowupDate) return false;
    if (filter === "OVERDUE") return lead.nextFollowupDate < today;
    if (filter === "TODAY") return lead.nextFollowupDate === today;
    if (filter === "UPCOMING") return lead.nextFollowupDate > today;
    return true;
  }), [filter, leads, today]);

  const updateLead = async (id: string, payload: { nextFollowupDate?: string; status?: LeadStageValue }) => {
    setBusyId(id);
    try {
      const response = await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!response.ok) throw new Error("Unable to update lead.");
      const data = (await response.json()) as { lead: { nextFollowupDate: string | null; status: LeadStageValue } };
      const next = leads.map((lead) => lead.id === id ? { ...lead, nextFollowupDate: data.lead.nextFollowupDate, status: data.lead.status } : lead);
      setLeads(next); onRefresh(next);
    } catch (error) { window.alert(error instanceof Error ? error.message : "Unable to update lead."); } finally { setBusyId(null); }
  };

  const sendFollowup = async (lead: FollowupLead) => {
    setBusyId(lead.id);
    try {
      const response = await fetch("/api/whatsapp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leadId: lead.id, templateName }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to send WhatsApp follow-up.");
      setLeads((current) => current.map((item) => item.id === lead.id ? { ...item, lastWhatsAppStatus: "SENT" } : item));
    } catch (error) { window.alert(error instanceof Error ? error.message : "Unable to send WhatsApp follow-up."); } finally { setBusyId(null); }
  };

  const tabs: [Filter, string][] = [["OVERDUE", "Overdue"], ["TODAY", "Due Today"], ["UPCOMING", "Upcoming"], ["ALL", "All Pending"]];
  return (
    <section className="border border-black bg-[#fffaf0] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-wider">Interactive Queue</p><h2 className="mt-1 text-xl font-bold">Lead follow-ups</h2></div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Follow-up filters">
          {tabs.map(([value, label]) => <button key={value} type="button" onClick={() => setFilter(value)} className={`border border-black px-3 py-1.5 text-xs font-bold ${filter === value ? "bg-[#f5c84b]" : "bg-white"}`}>{label}</button>)}
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {visible.length === 0 ? <p className="border border-dashed border-black p-5 text-sm">No follow-ups in this view.</p> : visible.map((lead) => {
          const urgency = lead.nextFollowupDate! < today ? "OVERDUE" : lead.nextFollowupDate === today ? "TODAY" : "UPCOMING";
          return <article key={lead.id} className="border border-black bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><Link href={`/crm/leads/${lead.id}`} className="font-bold underline">{lead.name}</Link><p className="mt-1 text-sm">{lead.destination || "Destination not set"} · {stageLabels[lead.status]}</p></div>
              <span className={`border border-black px-2 py-1 text-[10px] font-bold ${urgency === "OVERDUE" ? "bg-[#ffc6bd]" : urgency === "TODAY" ? "bg-[#fff4b8]" : "bg-[#eee7ff]"}`}>{urgency}</span>
            </div>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3"><p><strong>Follow-up:</strong> {lead.nextFollowupDate}</p><p><strong>Last WhatsApp:</strong> {lead.lastWhatsAppStatus as MessageStatusValue || "None"}</p><p><strong>Access:</strong> {role === "ADMIN" ? "All leads" : "Assigned to you"}</p></div>
            <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-black pt-3">
              <label className="text-[10px] font-bold uppercase">Reschedule<input type="date" defaultValue={lead.nextFollowupDate ?? ""} onChange={(event) => { if (event.target.value) void updateLead(lead.id, { nextFollowupDate: event.target.value }); }} disabled={busyId === lead.id} className="mt-1 block border border-black px-2 py-1.5 text-xs" /></label>
              <button type="button" disabled={busyId === lead.id} onClick={() => void sendFollowup(lead)} className="border border-black bg-[#6f45d9] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{busyId === lead.id ? "Working..." : "Send Follow-up WhatsApp"}</button>
              <button type="button" disabled={busyId === lead.id} onClick={() => void updateLead(lead.id, { status: "CONTACTED" })} className="border border-black bg-[#f5c84b] px-3 py-2 text-xs font-bold disabled:opacity-40">Mark Contacted</button>
            </div>
          </article>;
        })}
      </div>
    </section>
  );
}
