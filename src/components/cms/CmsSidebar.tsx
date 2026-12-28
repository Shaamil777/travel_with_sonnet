"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CMS_NAV_ITEMS } from "@/data/cms";
import { SITE_DATA } from "@/data/site";
import { WorkspaceSwitchModal } from "@/components/admin/WorkspaceSwitchModal";

export function CmsSidebar() {
  const pathname = usePathname();
  const [switchModalOpen, setSwitchModalOpen] = useState(false);

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-[var(--admin-sidebar-border)] bg-[var(--admin-sidebar-bg)] text-[var(--admin-sidebar-text)] md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto">
        <div className="border-b border-[var(--admin-sidebar-border)] p-5">
          <p className="text-xs uppercase tracking-wider text-[var(--admin-accent)]">
            Admin Panel · CMS
          </p>
          <Link
            href="/cms"
            className="mt-1 block text-lg font-bold text-[var(--admin-sidebar-text)]"
          >
            {SITE_DATA.brandName}
          </Link>
          <p className="mt-1 text-xs text-[var(--admin-sidebar-muted)]">Role: Admin Only</p>
        </div>

        <nav aria-label="CMS navigation" className="flex-1 p-3">
          <ul className="space-y-1.5 text-sm">
            {CMS_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/cms" ? pathname === "/cms" : pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block rounded-md px-3 py-2 transition-colors ${
                      isActive
                        ? "bg-[var(--admin-sidebar-btn-bg)] font-bold text-[var(--admin-sidebar-btn-text)]"
                        : "text-[var(--admin-sidebar-text)] hover:bg-[var(--admin-sidebar-border)]"
                    }`}
                  >
                    <span className="mr-1.5 text-xs opacity-75">{item.sectionCode}</span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 space-y-2 border-t border-[var(--admin-sidebar-border)] pt-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[var(--admin-sidebar-muted)]">
              Shortcuts
            </p>
            <button
              type="button"
              onClick={() => setSwitchModalOpen(true)}
              className="block w-full rounded-md bg-[var(--admin-sidebar-btn-bg)] px-3 py-2 text-center font-semibold text-[var(--admin-sidebar-btn-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-hover)]"
            >
              Switch to CRM →
            </button>
            <Link
              href="/"
              className="block rounded-md bg-[var(--admin-sidebar-btn-bg)] px-3 py-2 text-center font-semibold text-[var(--admin-sidebar-btn-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-hover)]"
            >
              View Public Website →
            </Link>
            <Link
              href="/packages"
              className="block rounded-md bg-[var(--admin-sidebar-btn-bg)] px-3 py-2 text-center font-semibold text-[var(--admin-sidebar-btn-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-hover)]"
            >
              Public Packages →
            </Link>
          </div>
        </nav>
      </aside>

      <WorkspaceSwitchModal
        open={switchModalOpen}
        target="CRM"
        placement="sidebar"
        onClose={() => setSwitchModalOpen(false)}
      />
    </>
  );
}
