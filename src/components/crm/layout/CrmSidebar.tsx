"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CRM_NAV_ITEMS, type CrmUserRole } from "@/lib/crmConstants";
import { WorkspaceSwitchModal } from "@/components/admin/WorkspaceSwitchModal";

interface CrmSidebarProps {
  role?: CrmUserRole;
}

export function CrmSidebar({ role = "ADMIN" }: CrmSidebarProps) {
  const pathname = usePathname();
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const visibleItems = CRM_NAV_ITEMS.filter((item) => !item.adminOnly || role === "ADMIN");

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-[var(--admin-sidebar-border)] bg-[var(--admin-sidebar-bg)] text-[var(--admin-sidebar-text)] md:sticky md:top-0 md:block md:h-dvh md:self-start md:overflow-y-auto">
        <div className="border-b border-[var(--admin-sidebar-border)] p-5">
          <p className="text-xs uppercase tracking-wider text-[var(--admin-accent)]">
            Travel with Sonnet
          </p>
          <p className="mt-1 text-base font-bold text-[var(--admin-sidebar-text)]">
            CRM Operations
          </p>
        </div>

        <nav aria-label="CRM Navigation" className="p-3">
          <ul className="space-y-1.5">
            {visibleItems.map((item) => {
              const isActive =
                item.href === "/crm" ? pathname === "/crm" : pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                      isActive
                        ? "bg-[var(--admin-sidebar-btn-bg)] font-bold text-[var(--admin-sidebar-btn-text)]"
                        : "text-[var(--admin-sidebar-text)] hover:bg-[var(--admin-sidebar-border)]"
                    }`}
                  >
                    <span>
                      <span className="mr-2 text-xs opacity-75">{item.code}</span>
                      {item.label}
                    </span>
                    {item.adminOnly && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          isActive
                            ? "bg-[var(--admin-sidebar-bg)] text-[var(--admin-accent)]"
                            : "bg-[var(--admin-sidebar-border)] text-[var(--admin-accent)]"
                        }`}
                      >
                        Admin
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-2 border-t border-[var(--admin-sidebar-border)] p-4 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[var(--admin-sidebar-muted)]">
            Quick Switch
          </p>
          {role === "ADMIN" && (
            <button
              type="button"
              onClick={() => setSwitchModalOpen(true)}
              className="block w-full rounded-md bg-[var(--admin-sidebar-btn-bg)] px-3 py-2 text-center font-semibold text-[var(--admin-sidebar-btn-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-hover)]"
            >
              Switch to CMS →
            </button>
          )}
          <Link
            href="/"
            className="block rounded-md bg-[var(--admin-sidebar-btn-bg)] px-3 py-2 text-center font-semibold text-[var(--admin-sidebar-btn-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-hover)]"
          >
            View Public Website →
          </Link>
        </div>
      </aside>

      <WorkspaceSwitchModal
        open={switchModalOpen}
        target="CMS"
        placement="sidebar"
        onClose={() => setSwitchModalOpen(false)}
      />
    </>
  );
}
