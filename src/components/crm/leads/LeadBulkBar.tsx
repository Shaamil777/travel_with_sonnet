"use client";

import { useState } from "react";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { LEAD_STAGES, type LeadStageValue } from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";

export type BulkAction =
  | { action: "assign"; assignedToUserId: string | null }
  | { action: "stage"; status: LeadStageValue }
  | { action: "delete" };

interface LeadBulkBarProps {
  count: number;
  isAdmin: boolean;
  staffUsers: CrmUserRecord[];
  busy: boolean;
  onClear: () => void;
  onApply: (action: BulkAction) => void;
}

const applyStyle = "rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-2 font-semibold text-[var(--admin-surface)] hover:bg-[var(--admin-primary-hover)] disabled:opacity-50";
const selectStyle = "min-w-0 flex-1 [&_ul]:bottom-full [&_ul]:mb-1 [&_ul]:max-h-[min(14rem,35dvh)] [&_ul]:min-w-0";

export function LeadBulkBar({ count, isAdmin, staffUsers, busy, onClear, onApply }: LeadBulkBarProps) {
  const [staff, setStaff] = useState("");
  const [stage, setStage] = useState<LeadStageValue | "">("");
  const [confirm, setConfirm] = useState(false);
  const disabled = busy || count > 500;
  const label = `${count} ${count === 1 ? "lead" : "leads"}`;

  return (
    <>
      <fieldset
        disabled={busy}
        aria-label="Bulk lead actions"
        aria-busy={busy}
        className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 flex min-w-0 flex-wrap items-center gap-2 overflow-visible rounded-[var(--admin-radius-md)] border border-[var(--admin-primary)] bg-[var(--admin-surface)] p-3 text-xs text-[var(--admin-text)] shadow-lg md:bottom-4"
      >
        <div className="flex w-full items-center gap-3 xl:w-auto">
          <strong aria-live="polite">{count} selected</strong>
          <button type="button" disabled={busy} onClick={onClear}
            className="p-2 font-semibold text-[var(--admin-primary)] hover:underline disabled:opacity-50">
            Clear
          </button>
          {isAdmin && (
            <button type="button" disabled={disabled} onClick={() => setConfirm(true)}
              className="ml-auto rounded-[var(--admin-radius-sm)] bg-[var(--admin-danger-bg)] px-3 py-2 font-semibold text-[var(--admin-danger)] disabled:opacity-50">
              Delete
            </button>
          )}
        </div>
        {isAdmin && (
          <div className="flex min-w-0 flex-[1_1_16rem] gap-2">
            <AdminSelect
              ariaLabel="Assign Staff"
              placeholder="Assign Staff"
              value={staff}
              disabled={disabled}
              onChange={setStaff}
              className={selectStyle}
              options={[
                { value: "UNASSIGNED", label: "Unassign" },
                ...staffUsers.map((user) => ({ value: user.id, label: user.name })),
              ]}
            />
            <button type="button" aria-label="Apply assignment" className={applyStyle}
              disabled={disabled || !staff}
              onClick={() => onApply({ action: "assign", assignedToUserId: staff === "UNASSIGNED" ? null : staff })}>
              Apply
            </button>
          </div>
        )}
        <div className="flex min-w-0 flex-[1_1_16rem] gap-2">
          <AdminSelect
            ariaLabel="Change Stage"
            placeholder="Change Stage"
            value={stage}
            disabled={disabled}
            onChange={(value) => setStage(value as LeadStageValue)}
            className={selectStyle}
            options={LEAD_STAGES}
          />
          <button type="button" aria-label="Apply stage" className={applyStyle}
            disabled={disabled || !stage}
            onClick={() => stage && onApply({ action: "stage", status: stage })}>
            Apply
          </button>
        </div>
        {count > 500 && <p role="alert" className="w-full">Select up to 500 leads per action.</p>}
      </fieldset>
      {isAdmin && (
        <ConfirmModal
          open={confirm}
          title={`Delete ${label}?`}
          message={`Permanently delete ${label} and their activity, notes, and message history? This cannot be undone.`}
          confirmLabel={`Delete ${label}`}
          danger
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            onApply({ action: "delete" });
          }}
        />
      )}
    </>
  );
}
