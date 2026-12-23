"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface WorkspaceSwitchModalProps {
  open: boolean;
  target: "CRM" | "CMS";
  placement?: "header" | "sidebar";
  onClose: () => void;
}

export function WorkspaceSwitchModal({
  open,
  target,
  placement = "header",
  onClose,
}: WorkspaceSwitchModalProps) {
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const destination = target === "CMS" ? "/cms" : "/crm";
  const label = target === "CMS" ? "CMS Workspace" : "CRM Workspace";

  const handleConfirm = () => {
    onClose();
    router.push(destination);
  };

  const positionClass =
    placement === "sidebar"
      ? "items-end justify-start p-4 md:pl-[16.5rem] md:pb-5"
      : "items-start justify-end p-4 md:pt-14 md:pr-6";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-switch-title"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex bg-[#1f1829]/25 ${positionClass}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[270px] rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3.5 text-[var(--admin-text)] shadow-lg"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="workspace-switch-title"
            className="text-xs font-bold text-[var(--admin-primary)]"
          >
            Switch to {target}?
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded px-1.5 py-0.5 text-[11px] text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-creme)]"
          >
            ✕
          </button>
        </div>

        <p className="mt-1.5 text-[11px] leading-snug text-[var(--admin-text-muted)]">
          Unsaved changes may be lost when leaving for {label}.
        </p>

        <div className="mt-3 flex justify-end gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-1 font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-accent-soft)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-2.5 py-1 font-semibold text-white transition-colors hover:bg-[var(--admin-primary-hover)]"
          >
            Switch →
          </button>
        </div>
      </div>
    </div>
  );
}
