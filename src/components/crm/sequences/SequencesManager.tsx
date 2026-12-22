"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DELAY_UNITS,
  ENROLLMENT_STATUS_LABEL,
  SEQUENCE_TRIGGERS,
  WHATSAPP_TEMPLATES,
  type DelayUnitValue,
  type SequenceTriggerValue,
} from "@/lib/crmConstants";
import type {
  CrmDripSequenceRecord,
  CrmDripStepRecord,
  CrmEnrollmentRecord,
} from "@/data/crm";
import type { WhatsAppMode } from "@/lib/whatsapp";

interface SequencesManagerProps {
  initialSequences: CrmDripSequenceRecord[];
  initialEnrollments: CrmEnrollmentRecord[];
  whatsappMode: WhatsAppMode;
}

function createEmptyStep(stepNumber: number): CrmDripStepRecord {
  return {
    id: `step-draft-${Date.now()}-${stepNumber}`,
    stepNumber,
    stepName: `Step ${stepNumber}`,
    delayValue: stepNumber === 1 ? 0 : 24,
    delayUnit: "HOURS",
    templateName: WHATSAPP_TEMPLATES[0].name,
    stopIfConverted: true,
    stopIfLost: true,
    stopIfOptedOut: true,
  };
}

export function SequencesManager({
  initialSequences,
  initialEnrollments,
  whatsappMode,
}: SequencesManagerProps) {
  const router = useRouter();
  const [sequences, setSequences] = useState<CrmDripSequenceRecord[]>(initialSequences);
  const [enrollments, setEnrollments] = useState<CrmEnrollmentRecord[]>(initialEnrollments);
  const [enrollmentFilter, setEnrollmentFilter] = useState("ALL");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [trigger, setTrigger] = useState<SequenceTriggerValue>("WEB_FORM");
  const [enabled, setEnabled] = useState(true);
  const [steps, setSteps] = useState<CrmDripStepRecord[]>([createEmptyStep(1)]);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const resetBuilder = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setTrigger("WEB_FORM");
    setEnabled(true);
    setSteps([createEmptyStep(1)]);
  };

  const startEdit = (seq: CrmDripSequenceRecord) => {
    setEditingId(seq.id);
    setName(seq.name);
    setDescription(seq.description);
    setTrigger(seq.trigger);
    setEnabled(seq.status === "ENABLED");
    setSteps(seq.steps.map((s) => ({ ...s })));
    setError(null);
    setNotice(`Editing sequence "${seq.name}".`);
  };

  const updateStep = (index: number, patch: Partial<CrmDripStepRecord>) => {
    setSteps((prev) => prev.map((s, idx) => (idx === index ? { ...s, ...patch } : s)));
  };

  const addStep = () => {
    setSteps((prev) => [...prev, createEmptyStep(prev.length + 1)]);
  };

  const removeStep = (index: number) => {
    if (steps.length <= 1) return;
    setSteps((prev) =>
      prev.filter((_, idx) => idx !== index).map((s, i) => ({ ...s, stepNumber: i + 1 })),
    );
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((s, i) => ({ ...s, stepNumber: i + 1 }));
    });
  };

  const refreshSequencesData = async () => {
    const res = await fetch("/api/sequences", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.sequences)) setSequences(data.sequences);
      if (Array.isArray(data.enrollments)) setEnrollments(data.enrollments);
    }
  };

  const handleSaveSequence = async (e: FormEvent) => {
    e.preventDefault();
    if (busyRef.current) return;

    setError(null);
    setNotice(null);

    if (name.trim().length < 3) {
      setError("Sequence name must be at least 3 characters.");
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      trigger,
      status: enabled ? "ENABLED" : "DISABLED",
      steps: steps.map((s, idx) => ({
        stepNumber: idx + 1,
        stepName: s.stepName.trim() || `Step ${idx + 1}`,
        delayValue: Math.max(0, Number.isFinite(s.delayValue) ? Math.floor(s.delayValue) : 0),
        delayUnit: s.delayUnit,
        templateName: s.templateName,
        stopIfConverted: s.stopIfConverted,
        stopIfLost: s.stopIfLost,
        stopIfOptedOut: s.stopIfOptedOut,
      })),
    };

    busyRef.current = true;
    setBusy(true);
    try {
      const url = editingId ? `/api/sequences/${editingId}` : "/api/sequences";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to save drip sequence.");
        return;
      }

      if (editingId) {
        setSequences((prev) => prev.map((s) => (s.id === editingId ? data.sequence : s)));
        setNotice(`Updated drip sequence "${data.sequence.name}" in PostgreSQL.`);
      } else {
        setSequences((prev) => [data.sequence, ...prev]);
        setNotice(`Created drip sequence "${data.sequence.name}" in PostgreSQL.`);
      }
      resetBuilder();
      router.refresh();
    } catch {
      setError("Network error while saving drip sequence.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const toggleSequenceStatus = async (seq: CrmDripSequenceRecord) => {
    if (busyRef.current) return;
    const nextStatus = seq.status === "ENABLED" ? "DISABLED" : "ENABLED";
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/sequences/${seq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to update sequence status.");
        return;
      }
      setSequences((prev) => prev.map((s) => (s.id === seq.id ? data.sequence : s)));
      setNotice(`Sequence "${seq.name}" set to ${nextStatus}.`);
      router.refresh();
    } catch {
      setError("Network error while updating sequence status.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const deleteSequence = async (seq: CrmDripSequenceRecord) => {
    if (busyRef.current) return;
    if (!window.confirm(`Delete drip sequence "${seq.name}" and its enrollment history?`)) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/sequences/${seq.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to delete sequence.");
        return;
      }
      setSequences((prev) => prev.filter((s) => s.id !== seq.id));
      setEnrollments((prev) => prev.filter((e) => e.sequenceId !== seq.id));
      if (editingId === seq.id) resetBuilder();
      setNotice(`Deleted drip sequence "${seq.name}".`);
      router.refresh();
    } catch {
      setError("Network error while deleting sequence.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const runDueStepsNow = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/sequences/run", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to run due drip steps.");
        return;
      }
      const s = data.summary ?? {};
      setNotice(
        `Due-step runner completed: checked ${s.checked ?? 0}, dispatched ${s.dispatched ?? 0}, completed ${s.completed ?? 0}, stopped ${s.stopped ?? 0}, failed ${s.failed ?? 0}.`,
      );
      await refreshSequencesData();
      router.refresh();
    } catch {
      setError("Network error while running due drip steps.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const stopEnrollment = async (enr: CrmEnrollmentRecord) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/leads/${enr.leadId}/enrollment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "STOP", enrollmentId: enr.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to stop enrollment.");
        return;
      }
      setEnrollments((prev) => prev.map((e) => (e.id === enr.id ? data.enrollment : e)));
      setNotice(`Stopped drip enrollment for "${enr.leadName}".`);
      router.refresh();
    } catch {
      setError("Network error while stopping enrollment.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const visibleEnrollments =
    enrollmentFilter === "ALL"
      ? enrollments
      : enrollments.filter((e) => e.status === enrollmentFilter);

  return (
    <div className="space-y-8 bg-white text-black">
      {/* 01 / Header & Runner Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">03 / Automation (Admin Only)</p>
          <h1 className="mt-1 text-2xl font-bold">WhatsApp Drip Sequences</h1>
          <p className="mt-1 text-xs">
            Configure multi-step WhatsApp follow-up sequences and monitor active lead enrollments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="border border-black px-2.5 py-1.5">
            WhatsApp Mode: {whatsappMode === "LIVE" ? "Meta Cloud API (Live)" : "Sandbox (Mock)"}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runDueStepsNow()}
            className="border border-black px-3 py-1.5 font-bold disabled:opacity-40"
          >
            {busy ? "Running..." : "Run Due Steps Now"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="border border-black p-3 text-xs font-bold">
          Error: {error}
        </div>
      )}

      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* 02 / Configured Sequences List */}
      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider">
          Configured Sequences ({sequences.length})
        </h2>
        {sequences.length === 0 ? (
          <p className="border border-black p-4 text-xs">
            No drip sequences configured yet. Create one below.
          </p>
        ) : (
          sequences.map((seq) => {
            const activeCount = enrollments.filter(
              (e) => e.sequenceId === seq.id && e.status === "ACTIVE",
            ).length;
            return (
              <article key={seq.id} className="space-y-3 border border-black p-5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="uppercase">
                      Trigger: <strong>{seq.trigger}</strong> · Status:{" "}
                      <span className="border border-black px-1.5 py-0.5 font-bold">
                        {seq.status}
                      </span>{" "}
                      · Active Enrollments: <strong>{activeCount}</strong>
                    </p>
                    <h3 className="mt-1 text-base font-bold">{seq.name}</h3>
                    {seq.description && <p className="mt-1">{seq.description}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(seq)}
                      className="border border-black px-3 py-1 font-bold disabled:opacity-40"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleSequenceStatus(seq)}
                      className="border border-black px-3 py-1 disabled:opacity-40"
                    >
                      {seq.status === "ENABLED" ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void deleteSequence(seq)}
                      className="border border-black px-3 py-1 disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 border-t border-black pt-3 md:grid-cols-3">
                  {seq.steps.map((step) => (
                    <div key={step.id} className="border border-black p-3">
                      <p className="font-bold">
                        Step 0{step.stepNumber}: {step.stepName}
                      </p>
                      <p className="mt-1">
                        Delay:{" "}
                        <strong>
                          {step.delayValue === 0
                            ? "Immediate"
                            : `${step.delayValue} ${step.delayUnit}`}
                        </strong>
                      </p>
                      <p className="mt-1">
                        Template: <code>{step.templateName}</code>
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* 03 / Create / Edit Sequence Builder */}
      <form onSubmit={handleSaveSequence} className="space-y-4 border border-black p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            {editingId ? "Edit Drip Sequence" : "Create New Drip Sequence"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetBuilder}
              className="border border-black px-3 py-1 text-xs"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="seq-name" className="mb-1 block text-xs font-bold uppercase">
              Sequence Name *
            </label>
            <input
              id="seq-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., New Web Enquiry Follow-up"
              className="w-full border border-black bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="seq-trigger" className="mb-1 block text-xs font-bold uppercase">
              Trigger Event
            </label>
            <select
              id="seq-trigger"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as SequenceTriggerValue)}
              className="w-full border border-black bg-white px-3 py-2 text-sm"
            >
              {SEQUENCE_TRIGGERS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="seq-desc" className="mb-1 block text-xs font-bold uppercase">
            Description
          </label>
          <input
            id="seq-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe when this sequence runs..."
            className="w-full border border-black bg-white px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          <span>Sequence Enabled (Active)</span>
        </label>

        {/* Steps Builder */}
        <div className="space-y-3 border-t border-black pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase">Sequence Steps ({steps.length})</p>
            <button
              type="button"
              onClick={addStep}
              className="border border-black px-3 py-1 text-xs font-bold"
            >
              + Add Step
            </button>
          </div>

          {steps.map((step, idx) => (
            <div key={step.id} className="space-y-3 border border-black p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>Step #{step.stepNumber}</strong>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    className="border border-black px-2 py-0.5 disabled:opacity-40"
                  >
                    Move Up
                  </button>
                  <button
                    type="button"
                    disabled={idx === steps.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    className="border border-black px-2 py-0.5 disabled:opacity-40"
                  >
                    Move Down
                  </button>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStep(idx)}
                      className="border border-black px-2 py-0.5"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                <div>
                  <label className="mb-1 block font-bold uppercase">Step Name</label>
                  <input
                    type="text"
                    value={step.stepName}
                    onChange={(e) => updateStep(idx, { stepName: e.target.value })}
                    className="w-full border border-black bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold uppercase">Delay Value</label>
                  <input
                    type="number"
                    min={0}
                    value={step.delayValue}
                    onChange={(e) => updateStep(idx, { delayValue: Number(e.target.value) })}
                    className="w-full border border-black bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold uppercase">Delay Unit</label>
                  <select
                    value={step.delayUnit}
                    onChange={(e) =>
                      updateStep(idx, { delayUnit: e.target.value as DelayUnitValue })
                    }
                    className="w-full border border-black bg-white px-2 py-1.5"
                  >
                    {DELAY_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold uppercase">WhatsApp Template</label>
                  <select
                    value={step.templateName}
                    onChange={(e) => updateStep(idx, { templateName: e.target.value })}
                    className="w-full border border-black bg-white px-2 py-1.5"
                  >
                    {WHATSAPP_TEMPLATES.map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={step.stopIfConverted}
                    onChange={(e) => updateStep(idx, { stopIfConverted: e.target.checked })}
                  />
                  <span>Stop if Converted</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={step.stopIfLost}
                    onChange={(e) => updateStep(idx, { stopIfLost: e.target.checked })}
                  />
                  <span>Stop if Lost</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={step.stopIfOptedOut}
                    onChange={(e) => updateStep(idx, { stopIfOptedOut: e.target.checked })}
                  />
                  <span>Stop if Opted Out</span>
                </label>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="border border-black px-5 py-2 text-xs font-bold disabled:opacity-40"
        >
          {busy ? "Saving..." : editingId ? "Update Sequence" : "Save Drip Sequence"}
        </button>
      </form>

      {/* 04 / Enrollment Monitor */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            Enrollment Monitor ({visibleEnrollments.length})
          </h2>
          <select
            aria-label="Filter enrollments by status"
            value={enrollmentFilter}
            onChange={(e) => setEnrollmentFilter(e.target.value)}
            className="border border-black bg-white px-2 py-1 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
            <option value="STOPPED">Stopped</option>
          </select>
        </div>

        <div className="overflow-x-auto border border-black">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black">
                <th className="p-3 font-bold">Lead</th>
                <th className="p-3 font-bold">Sequence</th>
                <th className="p-3 font-bold">Step Progress</th>
                <th className="p-3 font-bold">Next Run Time</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Stop Reason</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center">
                    No sequence enrollments found.
                  </td>
                </tr>
              ) : (
                visibleEnrollments.map((enr) => (
                  <tr key={enr.id} className="border-b border-black last:border-b-0">
                    <td className="p-3 font-bold">
                      <Link href={`/crm/leads/${enr.leadId}`} className="underline">
                        {enr.leadName}
                      </Link>
                    </td>
                    <td className="p-3">{enr.sequenceName}</td>
                    <td className="p-3">
                      Step {enr.currentStep} of {enr.totalSteps}
                    </td>
                    <td className="p-3">{enr.nextRunTime ?? "—"}</td>
                    <td className="p-3">
                      <span className="border border-black px-1.5 py-0.5 font-bold">
                        {ENROLLMENT_STATUS_LABEL[enr.status]}
                      </span>
                    </td>
                    <td className="p-3">{enr.stopReason ?? "—"}</td>
                    <td className="p-3">
                      {enr.status === "ACTIVE" || enr.status === "PAUSED" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void stopEnrollment(enr)}
                          className="border border-black px-2 py-1 font-bold disabled:opacity-40"
                        >
                          Stop
                        </button>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
