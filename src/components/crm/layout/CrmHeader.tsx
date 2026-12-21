"use client";

import { useState } from "react";
import Link from "next/link";
import type { CrmUserRole } from "@/lib/crmConstants";

interface CrmHeaderProps {
  userName: string;
  role: CrmUserRole;
}

export function CrmHeader({ userName, role }: CrmHeaderProps) {
  const [signingOut, setSigningOut] = useState(false);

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
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black bg-white px-6 py-3 text-xs text-black">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-bold uppercase tracking-wider">CRM Workspace</span>
        <span className="border border-black px-2 py-0.5">
          {userName} · {role}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href="/crm/leads/new" className="border border-black px-3 py-1.5 font-bold">
          + Add Manual Lead
        </Link>

        {/* Top-right CRM / CMS Workspace Switcher (Admin only) */}
        {role === "ADMIN" && (
          <div role="group" aria-label="Switch workspace" className="flex border border-black">
            <span
              aria-current="page"
              className="px-3 py-1.5 font-bold underline"
            >
              CRM
            </span>
            <Link href="/cms" className="border-l border-black px-3 py-1.5 hover:underline">
              CMS
            </Link>
          </div>
        )}

        <button
          type="button"
          disabled={signingOut}
          onClick={() => void handleLogout()}
          className="border border-black px-3 py-1.5 disabled:opacity-40"
        >
          {signingOut ? "Signing Out..." : "Sign Out"}
        </button>
      </div>
    </header>
  );
}
