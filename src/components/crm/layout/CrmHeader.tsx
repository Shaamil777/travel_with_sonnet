"use client";

import { useState } from "react";
import type { CrmUserRole } from "@/lib/crmConstants";
import type { CrmUserRecord } from "@/data/crm";
import { WorkspaceSwitchModal } from "@/components/admin/WorkspaceSwitchModal";
import { ManualLeadModal } from "@/components/crm/leads/ManualLeadModal";

interface CrmHeaderProps {
  userName: string;
  role: CrmUserRole;
  staffUsers?: CrmUserRecord[];
}

export function CrmHeader({ userName, role, staffUsers = [] }: CrmHeaderProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [addLeadModalOpen, setAddLeadModalOpen] = useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/login");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-2.5 text-xs text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] md:gap-4 md:px-6 md:py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold tracking-tight text-[var(--admin-primary)]">
            CRM Workspace
          </span>
          <span className="flex items-center gap-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-1 text-[var(--admin-text)]">
            <span className="font-medium">{userName}</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                role === "ADMIN"
                  ? "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]"
                  : "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]"
              }`}
            >
              {role}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAddLeadModalOpen(true)}
            className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[var(--admin-primary-hover)] md:px-3.5"
          >
            + <span className="hidden sm:inline">Add Manual </span>Lead
          </button>

          {/* Top-right CRM / CMS Workspace Switcher (Admin only) */}
          {role === "ADMIN" && (
            <div
              role="group"
              aria-label="Switch workspace"
              className="flex items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] p-0.5"
            >
              <span
                aria-current="page"
                className="rounded-[4px] bg-[var(--admin-primary)] px-3 py-1 font-semibold text-white"
              >
                CRM
              </span>
              <button
                type="button"
                onClick={() => setSwitchModalOpen(true)}
                className="rounded-[4px] px-3 py-1 font-medium text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-accent-soft)]"
              >
                CMS
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleLogout()}
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-1.5 font-medium text-[var(--admin-text-muted)] transition-colors hover:border-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)] hover:text-[var(--admin-danger)] disabled:opacity-40"
          >
            {signingOut ? "Signing Out..." : "Sign Out"}
          </button>
        </div>
      </header>

      <WorkspaceSwitchModal
        open={switchModalOpen}
        target="CMS"
        onClose={() => setSwitchModalOpen(false)}
      />

      <ManualLeadModal
        open={addLeadModalOpen}
        onClose={() => setAddLeadModalOpen(false)}
        staffUsers={staffUsers}
        isAdmin={role === "ADMIN"}
      />
    </>
  );
}
