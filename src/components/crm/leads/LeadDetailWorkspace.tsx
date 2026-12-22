"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ACTIVITY_TYPE_LABEL,
  ENROLLMENT_STATUS_LABEL,
  LEAD_SOURCE_LABEL,
  LEAD_STAGES,
  MESSAGE_STATUS_LABEL,
  WHATSAPP_TEMPLATES,
  getFollowupState,
  renderTemplatePreview,
  type LeadStageValue,
} from "@/lib/crmConstants";
import type {
  CrmActivityRecord,
  CrmEnrollmentRecord,
  CrmLeadRecord,
  CrmUserRecord,
  CrmWhatsAppMessageRecord,
} from "@/data/crm";
import type { WhatsAppMode } from "@/lib/whatsapp";

interface LeadDetailWorkspaceProps {
  initialLead: CrmLeadRecord;
  initialActivities: CrmActivityRecord[];
  initialMessages: CrmWhatsAppMessageRecord[];
  initialEnrollment: CrmEnrollmentRecord | null;
  staffUsers: CrmUserRecord[];
  availableSequences?: { id: string; name: string }[];
  whatsappMode?: WhatsAppMode;
  isAdmin?: boolean;
}

export function LeadDetailWorkspace({
  initialLead,
  initialActivities,
  initialMessages,
  initialEnrollment,
  staffUsers,
  availableSequences = [],
  whatsappMode = "SANDBOX",
  isAdmin = true,
}: LeadDetailWorkspaceProps) {
  const router = useRouter();
  const [lead, setLead] = useState<CrmLeadRecord>(initialLead);
  const [activities, setActivities] = useState<CrmActivityRecord[]>(initialActivities);
  const [messages, setMessages] = useState<CrmWhatsAppMessageRecord[]>(initialMessages);
  const [enrollment, setEnrollment] = useState<CrmEnrollmentRecord | null>(initialEnrollment);

  const [selectedTemplate, setSelectedTemplate] = useState(WHATSAPP_TEMPLATES[0].name);
  const [selectedSequenceId, setSelectedSequenceId] = useState(availableSequences[0]?.id ?? "");
  const [noteText, setNoteText] = useState("");
  const [activityFilter, setActivityFilter] = useState("ALL");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const busyRef = useRef(false);

  const followupState = getFollowupState(lead.nextFollowupDate, lead.status);

  const patchLead = async (
    body: Record<string, unknown>,
    successMsg: (stoppedDrips: number) => string,
  ) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data.error ?? "Failed to update lead.");
        return;
      }
      setLead(data.lead);
      if (Array.isArray(data.activities)) setActivities(data.activities);
      if ("enrollment" in data) setEnrollment(data.enrollment);
      setNotice(successMsg(data.stoppedDrips ?? 0));
      router.refresh();
    } catch {
      setNotice("Network error while updating lead.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleStageChange = (nextStage: LeadStageValue) => {
    void patchLead({ status: nextStage }, (stopped) =>
      stopped > 0
        ? `Stage updated to ${nextStage}. Active drip sequence stopped automatically.`
        : `Stage updated to ${nextStage}.`,
    );
  };

  const handleAssignStaff = (staffId: string) => {
    const assignedToUserId = staffId || null;
    const staffName = staffUsers.find((u) => u.id === staffId)?.name ?? "Unassigned";
    void patchLead({ assignedToUserId }, () => `Assigned lead to ${staffName}.`);
  };

  const handleToggleOptOut = () => {
    const nextOptOut = !lead.isOptedOut;
    void patchLead({ isOptedOut: nextOptOut }, (stopped) =>
      nextOptOut
        ? stopped > 0
          ? "WhatsApp Opt-out enabled. Active drip sequence stopped."
          : "WhatsApp Opt-out enabled."
        : "WhatsApp Opt-out cleared.",
    );
  };

  const handleSaveDetails = (e: FormEvent) => {
    e.preventDefault();
    void patchLead(
      {
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        destination: lead.destination,
        travelDates: lead.travelDates,
        numTravelers: lead.numTravelers,
        additionalDetails: lead.additionalDetails,
      },
      () => "Lead details saved to PostgreSQL.",
    );
  };

  const handleSaveFollowup = (e: FormEvent) => {
    e.preventDefault();
    void patchLead(
      { nextFollowupDate: lead.nextFollowupDate || null },
      () =>
        lead.nextFollowupDate
          ? `Follow-up scheduled for ${lead.nextFollowupDate}.`
          : "Follow-up date cleared.",
    );
  };

  const handleClearFollowup = () => {
    void patchLead({ nextFollowupDate: null }, () => "Follow-up date cleared.");
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim() || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: noteText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data.error ?? "Failed to add note.");
        return;
      }
      setActivities((prev) => [data.activity, ...prev]);
      setNoteText("");
      setNotice("Internal note saved to activity timeline.");
      router.refresh();
    } catch {
      setNotice("Network error while adding note.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleSendWhatsApp = async () => {
    if (busyRef.current) return;
    if (lead.isOptedOut) {
      setNotice("Blocked: Customer has opted out of WhatsApp messaging.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, templateName: selectedTemplate }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.message) {
        setMessages((prev) => [data.message, ...prev]);
      }
      if (data.activity) {
        setActivities((prev) => [data.activity, ...prev]);
      }
      if (!res.ok) {
        setNotice(data.error ?? "Failed to send WhatsApp template.");
        return;
      }
      setNotice(
        `WhatsApp template "${selectedTemplate}" sent (${data.mode === "LIVE" ? "Meta Cloud API" : "Sandbox"}) and logged to PostgreSQL.`,
      );
      router.refresh();
    } catch {
      setNotice("Network error while sending WhatsApp template.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleSimulateDelivery = async (
    messageId: string,
    status: "DELIVERED" | "READ" | "FAILED",
  ) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sandboxSimulate: true, messageId, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data.error ?? "Failed to simulate webhook delivery status.");
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, deliveryStatus: status } : m,
        ),
      );
      setNotice(`Simulated WhatsApp webhook update: ${status}.`);
      router.refresh();
    } catch {
      setNotice("Network error while simulating delivery status.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleEnrollmentAction = async (
    action: "ENROLL" | "PAUSE" | "RESUME" | "STOP",
  ) => {
    if (!isAdmin || busyRef.current) return;
    if (action === "ENROLL" && !selectedSequenceId) {
      setNotice("Select an enabled drip sequence first.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const payload =
        action === "ENROLL"
          ? { action, sequenceId: selectedSequenceId }
          : { action, enrollmentId: enrollment?.id };
      const res = await fetch(`/api/leads/${lead.id}/enrollment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data.error ?? `Failed to ${action.toLowerCase()} drip enrollment.`);
        return;
      }
      if ("enrollment" in data) setEnrollment(data.enrollment);
      if (Array.isArray(data.activities)) setActivities(data.activities);
      if (Array.isArray(data.messages)) setMessages(data.messages);
      setNotice(`Drip automation action "${action}" saved to PostgreSQL.`);
      router.refresh();
    } catch {
      setNotice("Network error while updating drip enrollment.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!isAdmin || busyRef.current) return;
    if (!window.confirm(`Delete lead "${lead.name}" permanently?`)) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice(data.error ?? "Failed to delete lead.");
        return;
      }
      router.refresh();
      router.push("/crm/leads");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const filteredActivities =
    activityFilter === "ALL"
      ? activities
      : activities.filter((a) => a.activityType === activityFilter);

  return (
    <div className="space-y-6 bg-white text-black">
      {/* 01 / Header & Quick Controls */}
      <div className="space-y-4 border-b border-black pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs">
              <Link href="/crm" className="underline">
                CRM
              </Link>{" "}
              /{" "}
              <Link href="/crm/leads" className="underline">
                Leads
              </Link>{" "}
              / <span>{lead.name}</span>
            </p>
            <h1 className="mt-1 text-2xl font-bold">{lead.name}</h1>
            <p className="mt-1 text-xs">
              {lead.phone} · {lead.email} · Source:{" "}
              <strong>{LEAD_SOURCE_LABEL[lead.source]}</strong> · Created: {lead.createdAt}
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            {isAdmin && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteLead()}
                className="border border-black px-3 py-1.5 disabled:opacity-40"
              >
                Delete Lead
              </button>
            )}
            <Link href="/crm/leads" className="border border-black px-3 py-1.5">
              ← Back to Leads
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border border-black p-4 text-xs">
          <label className="flex items-center gap-2">
            <span className="font-bold uppercase">Stage:</span>
            <select
              aria-label="Lead pipeline stage"
              disabled={busy}
              value={lead.status}
              onChange={(e) => handleStageChange(e.target.value as LeadStageValue)}
              className="border border-black bg-white px-2 py-1 text-xs disabled:opacity-40"
            >
              {LEAD_STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          {isAdmin && (
            <label className="flex items-center gap-2">
              <span className="font-bold uppercase">Assigned Staff:</span>
              <select
                aria-label="Assigned staff member"
                disabled={busy}
                value={lead.assignedToUserId ?? ""}
                onChange={(e) => handleAssignStaff(e.target.value)}
                className="border border-black bg-white px-2 py-1 text-xs disabled:opacity-40"
              >
                <option value="">Unassigned</option>
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleToggleOptOut}
            className="border border-black px-3 py-1 font-bold disabled:opacity-40"
          >
            WhatsApp: {lead.isOptedOut ? "Opted Out (Click to Opt In)" : "Opted In (Click to Opt Out)"}
          </button>
        </div>
      </div>

      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Details, WhatsApp */}
        <div className="space-y-6 lg:col-span-2">
          {/* 02 / Editable Customer & Trip Details */}
          <form onSubmit={handleSaveDetails} className="space-y-4 border border-black p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Customer &amp; Travel Requirements
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="detail-name" className="mb-1 block text-xs font-bold uppercase">
                  Customer Name
                </label>
                <input
                  id="detail-name"
                  type="text"
                  value={lead.name}
                  onChange={(e) => setLead({ ...lead, name: e.target.value })}
                  className="w-full border border-black bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="detail-phone" className="mb-1 block text-xs font-bold uppercase">
                  Phone
                </label>
                <input
                  id="detail-phone"
                  type="text"
                  value={lead.phone}
                  onChange={(e) => setLead({ ...lead, phone: e.target.value })}
                  className="w-full border border-black bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="detail-email" className="mb-1 block text-xs font-bold uppercase">
                  Email
                </label>
                <input
                  id="detail-email"
                  type="email"
                  value={lead.email}
                  onChange={(e) => setLead({ ...lead, email: e.target.value })}
                  className="w-full border border-black bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="detail-dest" className="mb-1 block text-xs font-bold uppercase">
                  Destination
                </label>
                <input
                  id="detail-dest"
                  type="text"
                  value={lead.destination}
                  onChange={(e) => setLead({ ...lead, destination: e.target.value })}
                  className="w-full border border-black bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="detail-dates" className="mb-1 block text-xs font-bold uppercase">
                  Travel Dates
                </label>
                <input
                  id="detail-dates"
                  type="text"
                  value={lead.travelDates}
                  onChange={(e) => setLead({ ...lead, travelDates: e.target.value })}
                  className="w-full border border-black bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="detail-group" className="mb-1 block text-xs font-bold uppercase">
                  Group Size
                </label>
                <input
                  id="detail-group"
                  type="number"
                  min={1}
                  value={lead.numTravelers ?? ""}
                  onChange={(e) =>
                    setLead({
                      ...lead,
                      numTravelers: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full border border-black bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="detail-notes" className="mb-1 block text-xs font-bold uppercase">
                Enquiry Details
              </label>
              <textarea
                id="detail-notes"
                rows={3}
                value={lead.additionalDetails}
                onChange={(e) => setLead({ ...lead, additionalDetails: e.target.value })}
                className="w-full border border-black bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="border border-black px-4 py-1.5 text-xs font-bold disabled:opacity-40"
            >
              {busy ? "Saving..." : "Save Lead Details"}
            </button>
          </form>

          {/* 05 / Outbound WhatsApp Messaging Panel */}
          <section className="space-y-4 border border-black p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider">
                WhatsApp Business Messaging (Approved Templates)
              </h2>
              <span className="border border-black px-2 py-0.5 text-[11px]">
                Mode: {whatsappMode === "LIVE" ? "Meta Cloud API (Live)" : "Sandbox"}
              </span>
            </div>

            {lead.isOptedOut ? (
              <div className="border border-black p-3 text-xs font-bold">
                Customer has opted out of WhatsApp messaging. Outbound template sending is disabled.
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="wa-template" className="mb-1 block text-xs font-bold uppercase">
                    Select Approved Template
                  </label>
                  <select
                    id="wa-template"
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                    className="w-full border border-black bg-white px-3 py-2 text-xs"
                  >
                    {WHATSAPP_TEMPLATES.map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.label} ({t.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border border-black p-3 text-xs">
                  <p className="font-bold uppercase">Message Preview:</p>
                  <p className="mt-1">
                    {renderTemplatePreview(selectedTemplate, {
                      name: lead.name,
                      destination: lead.destination,
                    })}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSendWhatsApp()}
                  className="border border-black px-4 py-2 text-xs font-bold disabled:opacity-40"
                >
                  {busy ? "Sending..." : "Send WhatsApp Template"}
                </button>
              </div>
            )}

            <div className="border-t border-black pt-4">
              <p className="mb-2 text-xs font-bold uppercase">
                Message History ({messages.length})
              </p>
              {messages.length === 0 ? (
                <p className="text-xs">No WhatsApp messages dispatched to this lead yet.</p>
              ) : (
                <ul className="space-y-3">
                  {messages.map((m) => (
                    <li key={m.id} className="border border-black p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <code>{m.templateName}</code>
                        <span className="border border-black px-1.5 py-0.5 font-bold">
                          {MESSAGE_STATUS_LABEL[m.deliveryStatus]}
                        </span>
                      </div>
                      <p className="mt-1.5">{m.messageContent}</p>
                      <p className="mt-1 text-[11px]">
                        Sent by {m.sentByUserName} · {m.sentAt} · ID: <code>{m.externalMessageId || "N/A"}</code>
                      </p>
                      {m.failureReason && (
                        <p className="mt-1 text-[11px] font-bold">
                          Failure: {m.failureReason}
                        </p>
                      )}
                      {whatsappMode === "SANDBOX" &&
                        (m.deliveryStatus === "SENT" || m.deliveryStatus === "DELIVERED") && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {m.deliveryStatus === "SENT" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleSimulateDelivery(m.id, "DELIVERED")}
                                className="border border-black px-2 py-0.5 text-[11px] disabled:opacity-40"
                              >
                                Simulate Delivered
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleSimulateDelivery(m.id, "READ")}
                              className="border border-black px-2 py-0.5 text-[11px] disabled:opacity-40"
                            >
                              Simulate Read
                            </button>
                          </div>
                        )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Follow-up, Drip Status, Notes & Activity Timeline */}
        <div className="space-y-6">
          {/* 03 / Follow-up & Reminder Card */}
          <form onSubmit={handleSaveFollowup} className="space-y-3 border border-black p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider">Next Follow-up</h2>
              <span className="border border-black px-2 py-0.5 text-[11px] font-bold">
                {followupState}
              </span>
            </div>
            <input
              type="date"
              aria-label="Next follow-up date"
              value={lead.nextFollowupDate ?? ""}
              onChange={(e) => setLead({ ...lead, nextFollowupDate: e.target.value || null })}
              className="w-full border border-black bg-white px-3 py-2 text-xs"
            />
            <div className="flex gap-2 text-xs">
              <button
                type="submit"
                disabled={busy}
                className="border border-black px-3 py-1.5 font-bold disabled:opacity-40"
              >
                Save Follow-up
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleClearFollowup}
                className="border border-black px-3 py-1.5 disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </form>

          {/* 04 / Drip Sequence Enrollment Card */}
          <section className="space-y-3 border border-black p-5 text-xs">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              WhatsApp Drip Automation
            </h2>
            {enrollment ? (
              <div className="space-y-1.5">
                <p>
                  <strong>Sequence:</strong> {enrollment.sequenceName}
                </p>
                <p>
                  <strong>Status:</strong>{" "}
                  <span className="border border-black px-1.5 py-0.5 font-bold">
                    {ENROLLMENT_STATUS_LABEL[enrollment.status]}
                  </span>
                </p>
                <p>
                  <strong>Progress:</strong> Step {enrollment.currentStep} of {enrollment.totalSteps}
                </p>
                <p>
                  <strong>Next Run:</strong> {enrollment.nextRunTime ?? "None"}
                </p>
                {enrollment.stopReason && (
                  <p>
                    <strong>Stop Reason:</strong> {enrollment.stopReason}
                  </p>
                )}

                {isAdmin && enrollment.status === "ACTIVE" && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleEnrollmentAction("STOP")}
                      className="border border-black px-2.5 py-1 disabled:opacity-40"
                    >
                      Stop Automation
                    </button>
                  </div>
                )}

                {isAdmin &&
                  enrollment.status === "STOPPED" &&
                  enrollment.stopReason === "MANUAL" &&
                  !lead.isOptedOut &&
                  lead.status !== "CONVERTED" &&
                  lead.status !== "LOST" && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleEnrollmentAction("RESUME")}
                        className="border border-black px-2.5 py-1 font-bold disabled:opacity-40"
                      >
                        Resume Sequence
                      </button>
                    </div>
                  )}
              </div>
            ) : (
              <p>This lead is not currently enrolled in any WhatsApp drip sequence.</p>
            )}

            {isAdmin &&
              availableSequences.length > 0 &&
              !lead.isOptedOut &&
              lead.status !== "CONVERTED" &&
              lead.status !== "LOST" && (
                <div className="space-y-2 border-t border-black pt-3">
                  <label htmlFor="enroll-seq" className="block font-bold uppercase">
                    Enroll in Sequence
                  </label>
                  <select
                    id="enroll-seq"
                    value={selectedSequenceId}
                    onChange={(e) => setSelectedSequenceId(e.target.value)}
                    className="w-full border border-black bg-white px-2 py-1.5 text-xs"
                  >
                    {availableSequences.map((seq) => (
                      <option key={seq.id} value={seq.id}>
                        {seq.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy || !selectedSequenceId}
                    onClick={() => void handleEnrollmentAction("ENROLL")}
                    className="border border-black px-3 py-1 font-bold disabled:opacity-40"
                  >
                    Enroll Lead
                  </button>
                </div>
              )}
          </section>

          {/* 06 / Internal Notes & Append-Only Activity Timeline */}
          <section className="space-y-4 border border-black p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Internal Notes &amp; Activity History
            </h2>

            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={3}
                aria-label="Add internal note"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add an internal note (append-only)..."
                className="w-full border border-black bg-white px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="border border-black px-3 py-1.5 text-xs font-bold disabled:opacity-40"
              >
                + Add Note
              </button>
            </form>

            <div className="border-t border-black pt-3">
              <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase">Timeline ({filteredActivities.length})</span>
                <select
                  aria-label="Filter activity timeline"
                  value={activityFilter}
                  onChange={(e) => setActivityFilter(e.target.value)}
                  className="border border-black bg-white px-2 py-1 text-xs"
                >
                  <option value="ALL">All Events</option>
                  <option value="NOTE_ADDED">Notes Only</option>
                  <option value="STATUS_CHANGED">Status Changes</option>
                  <option value="ASSIGNED">Assignments</option>
                  <option value="WHATSAPP_SENT">WhatsApp Sent</option>
                  <option value="DRIP_STOPPED">Drip Stopped</option>
                </select>
              </div>

              {filteredActivities.length === 0 ? (
                <p className="text-xs">No matching activity entries.</p>
              ) : (
                <ul className="space-y-3">
                  {filteredActivities.map((act) => (
                    <li key={act.id} className="border-b border-black pb-3 text-xs last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="border border-black px-1.5 py-0.5 text-[10px] font-bold">
                          {ACTIVITY_TYPE_LABEL[act.activityType]}
                        </span>
                        <span className="text-[11px]">{act.createdAt}</span>
                      </div>
                      <p className="mt-1">{act.description}</p>
                      <p className="mt-0.5 text-[11px]">By {act.userName}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
