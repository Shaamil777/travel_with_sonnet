"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CrmUserRole } from "@/lib/crmConstants";

interface CmsHeaderProps {
  userName: string;
  role: CrmUserRole;
}

export function CmsHeader({ userName, role }: CmsHeaderProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const avatarLabel = userName.trim().charAt(0).toUpperCase() || "U";

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
    }
  };

  return (
    <header className="relative border-b border-black bg-white text-xs text-black md:sticky md:top-0 md:z-30">
      <div className="flex h-12 min-w-0 items-center justify-between gap-2 px-3 md:hidden">
        <span className="shrink-0 font-bold uppercase tracking-wider">CMS</span>
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/cms/packages/new" className="shrink-0 border border-black px-2.5 py-1.5 font-bold">
            + Package
          </Link>
          <button
            type="button"
            aria-label={`Open profile menu for ${userName}`}
            aria-expanded={profileOpen}
            aria-controls="cms-mobile-profile-menu"
            onClick={() => setProfileOpen((open) => !open)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black bg-black font-bold text-white"
          >
            {avatarLabel}
          </button>
        </div>

        {profileOpen && (
          <div id="cms-mobile-profile-menu" className="absolute right-3 top-14 z-40 w-64 border border-black bg-white p-3 text-xs shadow-lg">
            <div className="border-b border-black pb-3">
              <p className="truncate font-bold">{userName}</p>
              <p className="mt-1 uppercase tracking-wider">{role}</p>
            </div>
            <div role="group" aria-label="Switch workspace" className="mt-3 flex border border-black">
              <Link href="/crm" className="flex-1 px-3 py-2 text-center hover:underline">CRM</Link>
              <span aria-current="page" className="flex-1 border-l border-black px-3 py-2 text-center font-bold underline">CMS</span>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              className="mt-3 w-full border border-black px-3 py-2 text-left disabled:opacity-40"
            >
              {signingOut ? "Signing Out..." : "Sign Out"}
            </button>
          </div>
        )}
      </div>

      <div className="hidden flex-wrap items-center justify-between gap-4 px-6 py-3 md:flex">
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

          <div role="group" aria-label="Switch workspace" className="flex border border-black">
            <Link href="/crm" className="px-3 py-1.5 hover:underline">CRM</Link>
            <span aria-current="page" className="border-l border-black px-3 py-1.5 font-bold underline">CMS</span>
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
      </div>
    </header>
  );
}
