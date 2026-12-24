"use client";

import { useState } from "react";
import type { CrmUserRole, WhatsAppTemplateOption } from "@/lib/crmConstants";

interface Props {
  role: CrmUserRole;
  enabled: boolean;
  templateName: string;
  templates: WhatsAppTemplateOption[];
  onRunComplete: (message: string) => void;
}

export function AutoFollowupControls({ role, enabled: initialEnabled, templateName: initialTemplate, templates, onRunComplete }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [templateName, setTemplateName] = useState(initialTemplate);
  const [busy, setBusy] = useState(false);

  if (role !== "ADMIN") return null;

  const toggle = (value: boolean) => {
    setEnabled(value);
    window.localStorage.setItem("tws-followups-enabled", String(value));
  };

  const runNow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/followups/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, templateName }),
      });
      const data = (await response.json()) as { sent?: number; skipped?: number; failed?: number; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to run follow-ups.");
      onRunComplete(`Run complete: ${data.sent ?? 0} sent, ${data.skipped ?? 0} skipped, ${data.failed ?? 0} failed.`);
    } catch (error) {
      onRunComplete(error instanceof Error ? error.message : "Unable to run follow-ups.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border border-black bg-[#eee7ff] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider">Automation Controls</p>
          <h2 className="mt-1 text-xl font-bold">Automated WhatsApp follow-ups</h2>
          <p className="mt-1 max-w-2xl text-sm">Due leads are protected against repeat automated sends on the same UTC day.</p>
        </div>
        <button type="button" onClick={() => toggle(!enabled)} className={`border border-black px-4 py-2 text-xs font-bold ${enabled ? "bg-[#f5c84b]" : "bg-white"}`}>
          Auto Follow-up: {enabled ? "ON" : "OFF"}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="min-w-[240px] flex-1 text-xs font-bold uppercase">
          Follow-up template
          <select value={templateName} onChange={(event) => setTemplateName(event.target.value)} className="mt-1 w-full border border-black bg-white px-3 py-2 text-sm font-normal">
            {templates.map((template) => <option key={template.name} value={template.name}>{template.label}</option>)}
          </select>
        </label>
        <button type="button" disabled={busy || !enabled} onClick={() => void runNow()} className="border border-black bg-black px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? "Running..." : "Run Due Follow-ups Now"}
        </button>
      </div>
    </section>
  );
}
