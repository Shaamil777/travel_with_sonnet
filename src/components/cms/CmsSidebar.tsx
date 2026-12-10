"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CMS_NAV_ITEMS } from "@/data/cms";
import { SITE_DATA } from "@/data/site";

export function CmsSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full border-b border-black bg-white text-black md:w-64 md:shrink-0 md:border-b-0 md:border-r">
      <div className="border-b border-black p-5">
        <p className="text-xs uppercase tracking-wider">Admin Panel · CMS</p>
        <Link href="/cms" className="mt-1 block text-lg font-bold">
          {SITE_DATA.brandName}
        </Link>
        <p className="mt-1 text-xs">Role: Admin Only (Wireframe)</p>
      </div>

      <nav aria-label="CMS navigation" className="p-4">
        <ul className="space-y-1 text-sm">
          {CMS_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/cms" ? pathname === "/cms" : pathname.startsWith(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`block border px-3 py-2 ${
                    isActive
                      ? "border-black font-bold underline"
                      : "border-transparent hover:border-black"
                  }`}
                >
                  {item.sectionCode} / {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 space-y-2 border-t border-black pt-4 text-xs">
          <p className="font-bold uppercase">Shortcuts</p>
          <Link href="/" className="block border border-black px-3 py-2 text-center">
            View Public Website →
          </Link>
          <Link href="/packages" className="block border border-black px-3 py-2 text-center">
            Public Packages →
          </Link>
          <Link href="/blog" className="block border border-black px-3 py-2 text-center">
            Public Blog →
          </Link>
        </div>
      </nav>
    </aside>
  );
}
