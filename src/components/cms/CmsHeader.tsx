"use client";

import { useState } from "react";
import Link from "next/link";
import type { CrmUserRole } from "@/lib/crmConstants";

interface CmsHeaderProps {
  userName: string;
  role: CrmUserRole;
}

export function CmsHeader({ userName, role }: CmsHeaderProps) {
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
        <span className="font-bold uppercase tracking-wider">CMS Workspace</span>
        <span className="border border-black px-2 py-0.5">
          {userName} · {role}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href="/cms/packages/new" className="border border-black px-3 py-1.5 font-bold">
          + Add Package
        </Link>
        <Link href="/cms/blog/new" className="border border-black px-3 py-1.5 font-bold">
          + Add Blog Post
        </Link>

        {/* Top-right CRM / CMS Workspace Switcher */}
        <div role="group" aria-label="Switch workspace" className="flex border border-black">
          <Link href="/crm" className="px-3 py-1.5 hover:underline">
            CRM
          </Link>
          <span
            aria-current="page"
            className="border-l border-black px-3 py-1.5 font-bold underline"
          >
            CMS
          </span>
        </div>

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
