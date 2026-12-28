import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { listCmsBanners } from "@/lib/cmsDb";
import { CmsBannerManager } from "@/components/cms/CmsBannerManager";

export const instant = false;

export const metadata: Metadata = {
  title: "Hero Banners | CMS — Travel with Sonnet",
};

export default async function CmsBannersPage() {
  const banners = await listCmsBanners();

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--admin-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-primary)]">
            05 / Banner Management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Homepage Hero Banners
          </h1>
          <p className="mt-1 text-sm text-[var(--admin-text-muted)]">
            Add, edit, reorder, activate, or deactivate promotional hero banners displayed on the
            public homepage.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3.5 py-2 text-xs font-medium text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] sm:w-auto"
        >
          View Homepage
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <CmsBannerManager initialBanners={banners} />
    </div>
  );
}
