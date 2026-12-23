"use client";

import { useEffect } from "react";
import type { CrmUserRecord } from "@/data/crm";
import { ManualLeadForm } from "@/components/crm/leads/ManualLeadForm";

interface ManualLeadModalProps {
  open: boolean;
  onClose: () => void;
  staffUsers: CrmUserRecord[];
  isAdmin: boolean;
}

export function ManualLeadModal({
  open,
  onClose,
  staffUsers,
  isAdmin,
}: ManualLeadModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-lead-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-end bg-[#1f1829]/25 p-4 md:pt-14 md:pr-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[78vh] w-full max-w-lg flex-col overflow-hidden rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-bg)] text-[var(--admin-text)] shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2.5">
          <h2
            id="manual-lead-modal-title"
            className="text-sm font-bold text-[var(--admin-primary)]"
          >
            Add Manual Lead
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2 py-0.5 text-[11px] font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-accent-soft)]"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          <ManualLeadForm
            staffUsers={staffUsers}
            isAdmin={isAdmin}
            onCancel={onClose}
            onSuccess={() => onClose()}
          />
        </div>
      </div>
    </div>
  );
}
