"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Play,
  Save,
  Square,
  UserRound,
  Workflow,
  Zap,
} from "lucide-react";
import {
  ENROLLMENT_STATUS_LABEL,
  WHATSAPP_TEMPLATES,
  getFollowupState,
  type EnrollmentStatusValue,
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
import { PackageDestinationPicker } from "@/components/shared/PackageDestinationPicker";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { AdminDatePicker } from "@/components/admin/AdminDatePicker";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { LeadDetailHeader } from "@/components/crm/leads/LeadDetailHeader";
import { LeadWhatsAppPanel } from "@/components/crm/leads/LeadWhatsAppPanel";
import { LeadActivityCard } from "@/components/crm/leads/LeadActivityCard";
import { ConvertToBookingModal } from "@/components/crm/bookings/ConvertToBookingModal";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FOLLOWUP_BADGE_STYLE: Record<string, string> = {
  OVERDUE: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
  TODAY: "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
  UPCOMING: "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]",
  NONE: "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]",
  COMPLETED: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
};

const ENROLLMENT_BADGE_STYLE: Record<EnrollmentStatusValue, string> = {
  ACTIVE: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  PAUSED: "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]",
  COMPLETED: "bg-[var(--admin-info-bg)] text-[var(--admin-info)]",
  STOPPED: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
};

const INPUT_CLASS =
  "w-full rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--admin-primary)]/15";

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
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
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
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice(data.error ?? "Failed to delete lead.");
        setDeleteModalOpen(false);
        return;
      }
      setDeleteModalOpen(false);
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

  const isErrorNotice = Boolean(
    notice &&
      /^(failed|blocked|network error|select an enabled)/i.test(notice.trim()),
  );

  const dripProgressPct =
    enrollment && enrollment.totalSteps > 0
      ? Math.min(
          100,
          Math.round((enrollment.currentStep / enrollment.totalSteps) * 100),
        )
      : 0;

  return (
    <div className="min-w-0 max-w-full space-y-6 text-[var(--admin-text)]">
      {/* 01 / Header & Quick Controls */}
      <LeadDetailHeader
        lead={lead}
        staffUsers={staffUsers}
        isAdmin={isAdmin}
        busy={busy}
        onStageChange={handleStageChange}
        onAssignStaff={handleAssignStaff}
        onToggleOptOut={handleToggleOptOut}
        onRequestDelete={() => setDeleteModalOpen(true)}
        onConvertToBooking={() => setBookingModalOpen(true)}
      />

      {notice && (
        <div
          role={isErrorNotice ? "alert" : "status"}
          className={`rounded-[var(--admin-radius-sm)] border px-4 py-3 text-xs font-medium ${
            isErrorNotice
              ? "border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]"
              : "border-[var(--admin-primary)]/30 bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]"
          }`}
        >
          <strong>{isErrorNotice ? "Notice:" : "Status:"}</strong> {notice}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Details, WhatsApp */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* 02 / Editable Customer & Trip Details */}
          <Card className="min-w-0 w-full overflow-visible">
            <CardHeader className="border-b border-[var(--admin-border)]">
              <CardTitle className="flex items-center gap-2">
                <UserRound
                  className="h-4 w-4 text-[var(--admin-primary)]"
                  aria-hidden="true"
                />
                Customer &amp; Travel Requirements
              </CardTitle>
              <CardDescription>
                Update contact details, destination, dates, and enquiry notes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveDetails} className="space-y-4">
                <div className="grid min-w-0 gap-4 md:grid-cols-2">
                  <div className="min-w-0">
                    <label
                      htmlFor="detail-name"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                    >
                      Customer Name
                    </label>
                    <input
                      id="detail-name"
                      type="text"
                      value={lead.name}
                      onChange={(e) => setLead({ ...lead, name: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="detail-phone"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                    >
                      Phone
                    </label>
                    <input
                      id="detail-phone"
                      type="text"
                      value={lead.phone}
                      onChange={(e) => setLead({ ...lead, phone: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="detail-email"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                    >
                      Email
                    </label>
                    <input
                      id="detail-email"
                      type="email"
                      value={lead.email}
                      onChange={(e) => setLead({ ...lead, email: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <PackageDestinationPicker
                    id="detail-dest"
                    label="Destination"
                    variant="admin"
                    value={lead.destination}
                    onChange={(val) =>
                      setLead((prev) => ({ ...prev, destination: val }))
                    }
                  />
                  <div className="min-w-0">
                    <label
                      htmlFor="detail-dates"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                    >
                      Travel Dates
                    </label>
                    <input
                      id="detail-dates"
                      type="text"
                      value={lead.travelDates}
                      onChange={(e) =>
                        setLead({ ...lead, travelDates: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="detail-group"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                    >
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
                          numTravelers: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="detail-notes"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                  >
                    Enquiry Details
                  </label>
                  <textarea
                    id="detail-notes"
                    rows={3}
                    value={lead.additionalDetails}
                    onChange={(e) =>
                      setLead({ ...lead, additionalDetails: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40 sm:w-auto"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {busy ? "Saving..." : "Save Lead Details"}
                </button>
              </form>
            </CardContent>
          </Card>

          {/* 05 / Outbound WhatsApp Messaging Panel */}
          <LeadWhatsAppPanel
            lead={lead}
            messages={messages}
            selectedTemplate={selectedTemplate}
            onTemplateChange={setSelectedTemplate}
            onSendWhatsApp={() => void handleSendWhatsApp()}
            onSimulateDelivery={(messageId, status) =>
              void handleSimulateDelivery(messageId, status)
            }
            whatsappMode={whatsappMode}
            busy={busy}
          />
        </div>

        {/* Right Column: Follow-up, Drip Status, Notes & Activity Timeline */}
        <div className="min-w-0 space-y-6">
          {/* 03 / Follow-up & Reminder Card */}
          <Card
            className={`min-w-0 w-full overflow-visible ${
              followupState === "OVERDUE"
                ? "border-[var(--admin-danger)]/40"
                : followupState === "TODAY"
                  ? "border-[var(--admin-accent)]"
                  : ""
            }`}
          >
            <CardHeader className="border-b border-[var(--admin-border)]">
              <CardTitle className="flex items-center gap-2">
                <CalendarClock
                  className="h-4 w-4 text-[var(--admin-primary)]"
                  aria-hidden="true"
                />
                Next Follow-up
              </CardTitle>
              <CardDescription>Schedule your next call or message</CardDescription>
              <CardAction>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    FOLLOWUP_BADGE_STYLE[followupState] ??
                    FOLLOWUP_BADGE_STYLE.NONE
                  }`}
                >
                  {followupState}
                </span>
              </CardAction>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveFollowup} className="space-y-3">
                <AdminDatePicker
                  ariaLabel="Next follow-up date"
                  value={lead.nextFollowupDate ?? ""}
                  onChange={(val) =>
                    setLead({ ...lead, nextFollowupDate: val || null })
                  }
                  placeholder="Select follow-up date"
                />
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-2 font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40 sm:flex-none"
                  >
                    Save Follow-up
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleClearFollowup}
                    className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 font-medium text-[var(--admin-text)] transition-colors hover:border-[var(--admin-primary)] disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* 04 / Drip Sequence Enrollment Card */}
          <Card className="min-w-0 w-full overflow-visible">
            <CardHeader className="border-b border-[var(--admin-border)]">
              <CardTitle className="flex items-center gap-2">
                <Workflow
                  className="h-4 w-4 text-[var(--admin-primary)]"
                  aria-hidden="true"
                />
                WhatsApp Drip Automation
              </CardTitle>
              <CardDescription>
                Automated follow-up sequence status &amp; controls
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {enrollment ? (
                <div className="space-y-2.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-bg)] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[var(--admin-text)]">
                      {enrollment.sequenceName}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${ENROLLMENT_BADGE_STYLE[enrollment.status]}`}
                    >
                      {ENROLLMENT_STATUS_LABEL[enrollment.status]}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
                      <span>Progress</span>
                      <span className="font-semibold tabular-nums text-[var(--admin-text)]">
                        Step {enrollment.currentStep} of {enrollment.totalSteps}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--admin-surface-creme)]">
                      <div
                        className="h-full rounded-full bg-[var(--admin-primary)] transition-all duration-300"
                        style={{ width: `${dripProgressPct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Next Run:{" "}
                    <strong className="font-medium text-[var(--admin-text)]">
                      {enrollment.nextRunTime ?? "None"}
                    </strong>
                  </p>
                  {enrollment.stopReason && (
                    <p className="text-[11px] text-[var(--admin-text-muted)]">
                      Stop Reason:{" "}
                      <strong className="font-medium text-[var(--admin-text)]">
                        {enrollment.stopReason}
                      </strong>
                    </p>
                  )}

                  {isAdmin && enrollment.status === "ACTIVE" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleEnrollmentAction("STOP")}
                      className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--admin-danger)] transition-colors hover:bg-[var(--admin-danger-bg)] disabled:opacity-40"
                    >
                      <Square className="h-3 w-3" aria-hidden="true" />
                      Stop Automation
                    </button>
                  )}

                  {isAdmin &&
                    enrollment.status === "STOPPED" &&
                    enrollment.stopReason === "MANUAL" &&
                    !lead.isOptedOut &&
                    lead.status !== "CONVERTED" &&
                    lead.status !== "LOST" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleEnrollmentAction("RESUME")}
                        className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-success)] px-3 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Resume Sequence
                      </button>
                    )}
                </div>
              ) : (
                <div className="rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] px-3.5 py-4 text-center text-[11px] text-[var(--admin-text-muted)]">
                  This lead is not currently enrolled in any WhatsApp drip
                  sequence.
                </div>
              )}

              {isAdmin &&
                availableSequences.length > 0 &&
                !lead.isOptedOut &&
                lead.status !== "CONVERTED" &&
                lead.status !== "LOST" && (
                  <div className="space-y-2.5 border-t border-[var(--admin-border)] pt-3">
                    <label
                      htmlFor="enroll-seq"
                      className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
                    >
                      Enroll in Sequence
                    </label>
                    <AdminSelect
                      id="enroll-seq"
                      compact
                      value={selectedSequenceId}
                      onChange={setSelectedSequenceId}
                      options={availableSequences.map((seq) => ({
                        value: seq.id,
                        label: seq.name,
                      }))}
                    />
                    <button
                      type="button"
                      disabled={busy || !selectedSequenceId}
                      onClick={() => void handleEnrollmentAction("ENROLL")}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-2 text-[11px] font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40 sm:w-auto"
                    >
                      <Zap className="h-3 w-3" aria-hidden="true" />
                      Enroll Lead
                    </button>
                  </div>
                )}
            </CardContent>
          </Card>

          {/* 06 / Internal Notes & Append-Only Activity Timeline */}
          <LeadActivityCard
            activities={filteredActivities}
            noteText={noteText}
            onNoteChange={setNoteText}
            onAddNote={handleAddNote}
            activityFilter={activityFilter}
            onFilterChange={setActivityFilter}
            busy={busy}
          />
        </div>
      </div>

      <ConfirmModal
        open={deleteModalOpen}
        title="Delete Lead?"
        message={`Permanently delete "${lead.name}" and all of its activity, notes, and message history?`}
        confirmLabel="Delete Lead"
        danger
        busy={busy}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={() => void handleDeleteLead()}
      />

      <ConvertToBookingModal
        open={bookingModalOpen}
        lead={lead}
        onClose={() => setBookingModalOpen(false)}
        onCreated={(booking) => {
          if (booking.lead.status === "CONVERTED" && lead.status !== "CONVERTED") {
            setLead((prev) => ({ ...prev, status: "CONVERTED" }));
          }
          setNotice(
            `Booking "${booking.packageTitle}" created! Open Bookings to record payments.`,
          );
          router.refresh();
        }}
      />
    </div>
  );
}
