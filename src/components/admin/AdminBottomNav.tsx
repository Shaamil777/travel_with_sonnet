"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CrmUserRole } from "@/lib/crmConstants";
import { WorkspaceSwitchModal } from "@/components/admin/WorkspaceSwitchModal";

interface AdminBottomNavProps {
  workspace: "CRM" | "CMS";
  role?: CrmUserRole;
}

type IconName =
  | "home"
  | "leads"
  | "bookings"
  | "drip"
  | "ai"
  | "pages"
  | "packages"
  | "blog"
  | "users"
  | "import"
  | "banners"
  | "media"
  | "switch"
  | "globe"
  | "arrowRight"
  | "arrowLeft";

interface NavTab {
  href?: string;
  label: string;
  exact?: boolean;
  icon: IconName;
  onClick?: () => void;
}

function TabIcon({ name, active }: { name: IconName; active?: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${
    active ? "text-[var(--admin-accent)]" : "text-[var(--admin-sidebar-muted)]"
  }`;

  switch (name) {
    case "home":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
        </svg>
      );
    case "leads":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "bookings":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
          <path d="M9 15l2 2 4-4" />
        </svg>
      );
    case "drip":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      );
    case "ai":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M9 10h.01M15 10h.01" />
        </svg>
      );
    case "pages":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
      );
    case "packages":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
        </svg>
      );
    case "blog":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      );
    case "users":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21v-1a6 6 0 0 1 12 0v1" />
          <path d="M18 8h4M20 6v4" />
        </svg>
      );
    case "import":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      );
    case "banners":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="8.5" cy="10.5" r="1.5" />
          <path d="M21 15l-5-5L5 19" />
        </svg>
      );
    case "media":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "switch":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case "globe":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}>
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case "arrowRight":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="h-4 w-4 text-[var(--admin-accent)]">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case "arrowLeft":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="h-4 w-4 text-[var(--admin-accent)]">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      );
  }
}

export function AdminBottomNav({ workspace, role = "ADMIN" }: AdminBottomNavProps) {
  const pathname = usePathname();
  const isAdmin = role === "ADMIN";
  const hasSecondPage = workspace === "CMS" || isAdmin;
  const switchTarget: "CRM" | "CMS" = workspace === "CRM" ? "CMS" : "CRM";

  const startsOnPageTwo =
    (workspace === "CRM" &&
      (pathname.startsWith("/crm/users") ||
        pathname.startsWith("/crm/leads/import") ||
        pathname.startsWith("/crm/whatsapp-ai"))) ||
    (workspace === "CMS" &&
      (pathname.startsWith("/cms/banners") || pathname.startsWith("/cms/media")));

  const [slid, setSlid] = useState(startsOnPageTwo);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);

  const pageOneTabs: NavTab[] =
    workspace === "CRM"
      ? isAdmin
        ? [
            { href: "/crm", label: "Home", exact: true, icon: "home" },
            { href: "/crm/leads", label: "Leads", icon: "leads" },
            { href: "/crm/bookings", label: "Bookings", icon: "bookings" },
            { href: "/crm/sequences", label: "Drip", icon: "drip" },
          ]
        : [
            { href: "/crm", label: "Home", exact: true, icon: "home" },
            { href: "/crm/leads", label: "Leads", icon: "leads" },
            { href: "/crm/bookings", label: "Bookings", icon: "bookings" },
            { href: "/", label: "Website", exact: true, icon: "globe" },
          ]
      : [
          { href: "/cms", label: "Home", exact: true, icon: "home" },
          { href: "/cms/pages", label: "Pages", icon: "pages" },
          { href: "/cms/packages", label: "Packages", icon: "packages" },
          { href: "/cms/blog", label: "Blog", icon: "blog" },
        ];

  const pageTwoTabs: NavTab[] =
    workspace === "CRM"
      ? [
          { href: "/crm/whatsapp-ai", label: "AI", icon: "ai" },
          { href: "/crm/users", label: "Users", icon: "users" },
          { href: "/crm/leads/import", label: "Import", icon: "import" },
          { label: "CMS", icon: "switch", onClick: () => setSwitchModalOpen(true) },
          { href: "/", label: "Site", exact: true, icon: "globe" },
        ]
      : [
          { href: "/cms/banners", label: "Banners", icon: "banners" },
          { href: "/cms/media", label: "Media", icon: "media" },
          { label: "CRM", icon: "switch", onClick: () => setSwitchModalOpen(true) },
          { href: "/", label: "Site", exact: true, icon: "globe" },
        ];

  const isTabActive = (tab: NavTab) => {
    if (!tab.href) return false;
    if (tab.exact) return pathname === tab.href;
    if (tab.href === "/crm/leads") {
      return (
        pathname === "/crm/leads" ||
        (pathname.startsWith("/crm/leads/") && !pathname.startsWith("/crm/leads/import"))
      );
    }
    return pathname.startsWith(tab.href);
  };

  const renderTab = (tab: NavTab) => {
    const active = isTabActive(tab);
    const baseCls = `flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] transition-colors ${
      active
        ? "bg-[var(--admin-sidebar-btn-bg)] font-bold text-[var(--admin-sidebar-btn-text)]"
        : "text-[var(--admin-sidebar-muted)] hover:bg-[var(--admin-sidebar-border)] hover:text-[var(--admin-sidebar-text)]"
    }`;

    if (tab.onClick) {
      return (
        <button key={tab.label} type="button" onClick={tab.onClick} className={baseCls}>
          <TabIcon name={tab.icon} active={false} />
          <span className="truncate">{tab.label}</span>
        </button>
      );
    }

    return (
      <Link key={tab.href} href={tab.href!} className={baseCls}>
        <TabIcon name={tab.icon} active={active} />
        <span className="truncate">{tab.label}</span>
      </Link>
    );
  };

  return (
    <>
      {/* Fixed Sliding Mobile Bottom Bar */}
      <nav
        aria-label={`${workspace} mobile navigation`}
        className="fixed inset-x-0 bottom-0 z-30 overflow-hidden border-t border-[var(--admin-sidebar-border)] bg-[var(--admin-sidebar-bg)] pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] shadow-[0_-2px_10px_rgba(31,24,41,0.18)] md:hidden"
      >
        {!hasSecondPage ? (
          <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2">
            {pageOneTabs.map(renderTab)}
          </div>
        ) : (
          <div className="mx-auto max-w-md overflow-hidden">
            <div
              className={`flex w-[200%] transition-transform duration-300 ease-out ${
                slid ? "-translate-x-1/2" : "translate-x-0"
              }`}
            >
              {/* Slide 1: 4 primary tabs + Right Arrow on right */}
              <div className="grid w-1/2 grid-cols-5 gap-1 px-2">
                {pageOneTabs.map(renderTab)}
                <button
                  type="button"
                  aria-label="Show more navigation options"
                  onClick={() => setSlid(true)}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[var(--admin-sidebar-border)]/70 py-1.5 text-[10px] font-semibold text-[var(--admin-sidebar-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-bg)]"
                >
                  <TabIcon name="arrowRight" />
                  <span>More</span>
                </button>
              </div>

              {/* Slide 2: Left Arrow on left + remaining options */}
              <div
                className={`grid w-1/2 gap-1 px-1.5 ${
                  pageTwoTabs.length === 5 ? "grid-cols-6" : "grid-cols-5"
                }`}
              >
                <button
                  type="button"
                  aria-label="Back to primary navigation"
                  onClick={() => setSlid(false)}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[var(--admin-sidebar-border)]/70 py-1.5 text-[10px] font-semibold text-[var(--admin-sidebar-text)] transition-colors hover:bg-[var(--admin-sidebar-btn-bg)]"
                >
                  <TabIcon name="arrowLeft" />
                  <span>Back</span>
                </button>
                {pageTwoTabs.map(renderTab)}
              </div>
            </div>
          </div>
        )}
      </nav>

      <WorkspaceSwitchModal
        open={switchModalOpen}
        target={switchTarget}
        placement="header"
        onClose={() => setSwitchModalOpen(false)}
      />
    </>
  );
}
