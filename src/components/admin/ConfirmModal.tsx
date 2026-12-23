"use client";

import { useEffect } from "react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1829]/35 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-[var(--admin-radius-md)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-[var(--admin-text)] shadow-xl"
      >
        <div className="flex items-start justify-between gap-2">
          <h2
            id="admin-confirm-title"
            className={`text-sm font-bold ${
              danger ? "text-[var(--admin-danger)]" : "text-[var(--admin-primary)]"
            }`}
          >
            {title}
          </h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Close dialog"
            onClick={onCancel}
            className="rounded px-1.5 py-0.5 text-xs text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-creme)] disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[var(--admin-text-muted)]">{message}</p>

        <div className="mt-4 flex justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-1.5 font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-accent-soft)] disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-[var(--admin-radius-sm)] px-3 py-1.5 font-semibold text-white transition-colors disabled:opacity-40 ${
              danger
                ? "bg-[var(--admin-danger)] hover:opacity-90"
                : "bg-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)]"
            }`}
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
