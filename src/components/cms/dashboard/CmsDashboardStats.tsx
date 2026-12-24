import Link from "next/link";
import {
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  LayoutTemplate,
  Package,
  PanelsTopLeft,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export interface CmsDashboardStatsProps {
  packages: {
    total: number;
    published: number;
    draft: number;
    featured: number;
  };
  blogPosts: {
    total: number;
    published: number;
    draft: number;
  };
  pages: {
    total: number;
    published: number;
    draft: number;
  };
  banners: {
    total: number;
    active: number;
  };
  media: {
    total: number;
    missingAltCount: number;
  };
}

export function CmsDashboardStats({
  packages,
  blogPosts,
  pages,
  banners,
  media,
}: CmsDashboardStatsProps) {
  const hasMissingAlt = media.missingAltCount > 0;

  return (
    <section aria-labelledby="cms-stats-heading" className="space-y-3">
      <h2
        id="cms-stats-heading"
        className="text-xs font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]"
      >
        Content Overview
      </h2>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {/* 1. Packages */}
        <Link
          href="/cms/packages"
          className="group block rounded-[var(--admin-radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-bg)]"
        >
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Packages
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]">
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {packages.total}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--admin-text-muted)]">
                  <span>
                    <span className="font-semibold text-[var(--admin-success)]">
                      {packages.published}
                    </span>{" "}
                    Published
                  </span>
                  <span>
                    <span className="font-semibold text-[var(--admin-text)]">
                      {packages.draft}
                    </span>{" "}
                    Draft
                  </span>
                  <span>
                    <span className="font-semibold text-[var(--admin-accent-text)]">
                      {packages.featured}
                    </span>{" "}
                    Featured
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 2. Blog Posts */}
        <Link
          href="/cms/blog"
          className="group block rounded-[var(--admin-radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-bg)]"
        >
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Blog Posts
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--admin-radius-sm)] bg-[var(--admin-info-bg)] text-[var(--admin-info)]">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {blogPosts.total}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--admin-text-muted)]">
                  <span>
                    <span className="font-semibold text-[var(--admin-success)]">
                      {blogPosts.published}
                    </span>{" "}
                    Published
                  </span>
                  <span>
                    <span className="font-semibold text-[var(--admin-text)]">
                      {blogPosts.draft}
                    </span>{" "}
                    Draft
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 3. Pages */}
        <Link
          href="/cms/pages"
          className="group block rounded-[var(--admin-radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-bg)]"
        >
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Pages
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--admin-radius-sm)] bg-[var(--admin-surface-creme)] text-[var(--admin-text)]">
                  <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {pages.total}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--admin-text-muted)]">
                  <span>
                    <span className="font-semibold text-[var(--admin-success)]">
                      {pages.published}
                    </span>{" "}
                    Published
                  </span>
                  <span>
                    <span className="font-semibold text-[var(--admin-text)]">
                      {pages.draft}
                    </span>{" "}
                    Draft
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 4. Banners */}
        <Link
          href="/cms/banners"
          className="group block rounded-[var(--admin-radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-bg)]"
        >
          <Card
            size="sm"
            className="h-full transition-colors group-hover:border-[var(--admin-primary)]"
          >
            <CardContent className="flex h-full flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Banners
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--admin-radius-sm)] bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]">
                  <PanelsTopLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {banners.total}
                </p>
                <div className="mt-1.5">
                  <span className="inline-flex items-center rounded-full border border-[var(--admin-success)]/30 bg-[var(--admin-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--admin-success)]">
                    {banners.active} Active
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* 5. Media */}
        <Link
          href="/cms/media"
          className="group block rounded-[var(--admin-radius-md)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-bg)]"
        >
          <Card
            size="sm"
            className={`h-full transition-colors ${
              hasMissingAlt
                ? "border-[var(--admin-warning)]/40 bg-[var(--admin-warning-bg)]/45 group-hover:border-[var(--admin-warning)]"
                : "group-hover:border-[var(--admin-primary)]"
            }`}
          >
            <CardContent className="flex h-full flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Media
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--admin-radius-sm)] ${
                    hasMissingAlt
                      ? "bg-[var(--admin-warning-bg)] text-[var(--admin-warning)]"
                      : "bg-[var(--admin-primary-soft)] text-[var(--admin-primary)]"
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-[var(--admin-text)]">
                  {media.total}
                </p>
                {hasMissingAlt ? (
                  <div className="mt-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--admin-warning)]/35 bg-[var(--admin-warning-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--admin-warning)]">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {media.missingAltCount} missing alt
                    </span>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[var(--admin-text-muted)]">
                    All assets have alt text
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </section>
  );
}
