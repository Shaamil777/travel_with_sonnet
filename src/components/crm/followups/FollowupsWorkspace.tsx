"use client";

import { useState } from "react";
import type { CrmUserRole, LeadStageValue, MessageStatusValue, WhatsAppTemplateOption } from "@/lib/crmConstants";
import { FollowupMetricsStrip } from "./FollowupMetricsStrip";
import { AutoFollowupControls } from "./AutoFollowupControls";
import { FollowupQueueList } from "./FollowupQueueList";

export interface FollowupMetrics { overdue: number; dueToday: number; activeDrips: number; deliveryRate: number; readRate: number; }
export interface FollowupLead { id: string; name: string; destination: string | null; status: LeadStageValue; assignedToUserId: string | null; nextFollowupDate: string | null; lastWhatsAppStatus: MessageStatusValue | null; }

export function FollowupsWorkspace({ userRole, initialLeads, initialMetrics, initialEnabled, initialTemplateName }: { userRole: CrmUserRole; initialLeads: FollowupLead[]; initialMetrics: FollowupMetrics; initialEnabled: boolean; initialTemplateName: string }) {
  const [leads, setLeads] = useState(initialLeads);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [notice, setNotice] = useState("");
  const templates: WhatsAppTemplateOption[] = [
    { name: "enquiry_acknowledgement_v1", label: "Step 01 — Enquiry Acknowledgement", body: "" },
    { name: "itinerary_assistance_v1", label: "Step 02 — Itinerary & Package Assistance", body: "" },
    { name: "offer_callback_v1", label: "Step 03 — Offer & Callback", body: "" },
    { name: "custom_quote_ready_v1", label: "Custom Itinerary Ready", body: "" },
  ];
  const refresh = async () => {
    const response = await fetch("/api/followups", { cache: "no-store" });
    if (!response.ok) return;
    const data = (await response.json()) as { leads: FollowupLead[]; metrics: FollowupMetrics };
    setLeads(data.leads);
    setMetrics(data.metrics);
  };

  return <div className="mx-auto max-w-7xl space-y-6 bg-white text-black">
    <header className="border-b border-black pb-4"><p className="text-xs font-bold uppercase tracking-wider">CRM / WhatsApp Automation</p><h1 className="mt-1 text-2xl font-bold">Lead Follow-ups</h1><p className="mt-1 text-sm">Manage due customer follow-ups and monitor drip performance.</p></header>
    {notice && <div role="status" className="border border-black bg-[#fff4b8] p-3 text-sm">{notice}</div>}
    <FollowupMetricsStrip metrics={metrics} />
    <AutoFollowupControls role={userRole} enabled={initialEnabled} templateName={initialTemplateName} templates={templates} onRunComplete={(message) => { setNotice(message); void refresh(); }} />
    <FollowupQueueList leads={leads} role={userRole} templateName={initialTemplateName} onRefresh={(next) => { setLeads(next); void refresh(); }} />
  </div>;
}
