import Link from "next/link";
import { SITE_DATA } from "@/data/site";

export function Navbar() {
  return (
    <header className="w-full border-b border-black bg-white text-black">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div>
          <Link href="/" className="text-lg font-bold tracking-tight text-black">
            {SITE_DATA.brandName}
          </Link>
          <p className="text-xs text-black">{SITE_DATA.tagline}</p>
        </div>

        <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-6 text-sm">
          {SITE_DATA.navbar.links.map((link) => (
            <Link key={link.href} href={link.href} className="text-black underline-offset-4 hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href={SITE_DATA.navbar.cta.href}
            className="border border-black bg-white px-4 py-2 text-sm font-medium text-black"
          >
            {SITE_DATA.navbar.cta.label}
          </Link>
        </div>
      </div>
    </header>
  );
}
