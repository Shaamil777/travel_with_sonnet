"use client";

import { useState } from "react";
import Link from "next/link";
import type { CrmUserRole } from "@/lib/crmConstants";
import { WorkspaceSwitchModal } from "@/components/admin/WorkspaceSwitchModal";

interface CmsHeaderProps {
  userName: string;
  role: CrmUserRole;
}

export function CmsHeader({ userName, role }: CmsHeaderProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);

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
            CMS Workspace
          </span>
          <span className="flex items-center gap-2 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-2.5 py-1 text-[var(--admin-text)]">
            <span className="font-medium">{userName}</span>
            <span className="rounded bg-[var(--admin-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--admin-accent-text)]">
              {role}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/cms/packages/new"
            className="rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[var(--admin-primary-hover)] md:px-3.5"
          >
            + <span className="hidden sm:inline">Add </span>Package
          </Link>
          <Link
            href="/cms/blog/new"
            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3 py-1.5 font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-accent-soft)] md:px-3.5"
          >
            + <span className="hidden sm:inline">Add </span>Blog
          </Link>

          {/* Top-right CRM / CMS Workspace Switcher */}
          <div
            role="group"
            aria-label="Switch workspace"
            className="flex items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setSwitchModalOpen(true)}
              className="rounded-[4px] px-3 py-1 font-medium text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-accent-soft)]"
            >
              CRM
            </button>
            <span
              aria-current="page"
              className="rounded-[4px] bg-[var(--admin-primary)] px-3 py-1 font-semibold text-white"
            >
              CMS
            </span>
          </div>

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
        target="CRM"
        onClose={() => setSwitchModalOpen(false)}
      />
    </>
  );
}
