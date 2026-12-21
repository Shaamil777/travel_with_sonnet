"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CRM_NAV_ITEMS, type CrmUserRole } from "@/lib/crmConstants";

interface CrmSidebarProps {
  role?: CrmUserRole;
}

export function CrmSidebar({ role = "ADMIN" }: CrmSidebarProps) {
  const pathname = usePathname();
  const visibleItems = CRM_NAV_ITEMS.filter((item) => !item.adminOnly || role === "ADMIN");

  return (
    <aside className="w-full shrink-0 border-b border-black bg-white text-black md:w-64 md:border-r md:border-b-0">
      <div className="border-b border-black p-4">
        <p className="text-xs uppercase tracking-wider">Travel with Sonnet</p>
        <p className="mt-1 text-base font-bold">CRM Operations</p>
      </div>

      <nav aria-label="CRM Navigation" className="p-3">
        <ul className="space-y-1">
          {visibleItems.map((item) => {
            const isActive =
              item.href === "/crm" ? pathname === "/crm" : pathname.startsWith(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center justify-between border px-3 py-2 text-sm ${
                    isActive ? "border-black font-bold underline" : "border-transparent hover:border-black"
                  }`}
                >
                  <span>
                    <span className="mr-2 text-xs">{item.code}</span>
                    {item.label}
                  </span>
                  {item.adminOnly && <span className="text-[10px] uppercase">[Admin]</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-black p-4 text-xs space-y-2">
        <p className="font-bold uppercase">Quick Switch</p>
        {role === "ADMIN" && (
          <Link href="/cms" className="block border border-black px-3 py-1.5 text-center">
            Switch to CMS →
          </Link>
        )}
        <Link href="/" className="block border border-black px-3 py-1.5 text-center">
          View Public Website →
        </Link>
      </div>
    </aside>
  );
}
