import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PUBLIC_PACKAGE_STATUSES, readCmsStore } from "@/lib/cmsStore";
import { listCmsBanners, listCmsPackages } from "@/lib/cmsDb";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { Card, CardContent } from "@/components/ui/card";
import { CmsDashboardStats } from "@/components/cms/dashboard/CmsDashboardStats";
import {
  CmsContentHealthCard,
  type ContentHealthIssue,
} from "@/components/cms/dashboard/CmsContentHealthCard";
import { CmsRecentActivityCard } from "@/components/cms/dashboard/CmsRecentActivityCard";

export const instant = false;

export const metadata: Metadata = {
  title: "CMS Dashboard | Travel with Sonnet",
  description: "Admin content management dashboard for Travel with Sonnet.",
};

export default async function CmsDashboardPage() {
  const [store, packages, banners, user] = await Promise.all([
    readCmsStore(),
    listCmsPackages(),
    listCmsBanners(),
    getCurrentCrmUser(),
  ]);
  const greetingName = user?.name?.trim() || "Admin";

  const packageStats = {
    total: packages.length,
    published: packages.filter((pkg) =>
      PUBLIC_PACKAGE_STATUSES.includes(pkg.status),
    ).length,
    draft: packages.filter((pkg) => pkg.status === "Draft").length,
    featured: packages.filter((pkg) => pkg.isFeatured).length,
  };

  const blogStats = {
    total: store.blogPosts.length,
    published: store.blogPosts.filter((post) => post.status === "Published").length,
    draft: store.blogPosts.filter((post) => post.status === "Draft").length,
  };

  const pageStats = {
    total: store.pages.length,
    published: store.pages.filter((page) => page.status === "Published").length,
    draft: store.pages.filter((page) => page.status === "Draft").length,
  };

  const bannerStats = {
    total: banners.length,
    active: banners.filter((banner) => banner.active).length,
  };

  const mediaStats = {
    total: store.media.length,
    missingAltCount: store.media.filter((item) => !item.altText?.trim()).length,
  };

  const healthIssues: ContentHealthIssue[] = [];

  for (const pkg of packages) {
    if (pkg.status === "Archived") continue;
    const href = `/cms/packages/${pkg.slug}/edit`;

    if (pkg.status === "Draft") {
      healthIssues.push({
        id: `pkg-draft-${pkg.slug}`,
        category: "Package",
        name: pkg.title,
        problem: "Draft status — not visible on the public website.",
        href,
        severity: "draft",
      });
    }

    const missingTitle = !pkg.seo?.metaTitle?.trim();
    const missingDesc = !pkg.seo?.metaDescription?.trim();
    if (missingTitle || missingDesc) {
      healthIssues.push({
        id: `pkg-seo-${pkg.slug}`,
        category: "Package",
        name: pkg.title,
        problem:
          missingTitle && missingDesc
            ? "Missing SEO meta title and meta description."
            : missingTitle
              ? "Missing SEO meta title."
              : "Missing SEO meta description.",
        href,
        severity: "seo",
      });
    }

    if (!pkg.featuredImageAlt?.trim()) {
      healthIssues.push({
        id: `pkg-alt-${pkg.slug}`,
        category: "Package",
        name: pkg.title,
        problem: "Missing featured image alt text.",
        href,
        severity: "alt",
      });
    }
  }

  for (const post of store.blogPosts) {
    const href = `/cms/blog/${post.slug}/edit`;

    if (post.status === "Draft") {
      healthIssues.push({
        id: `blog-draft-${post.slug}`,
        category: "Blog Post",
        name: post.title,
        problem: "Draft status — not visible on the public website.",
        href,
        severity: "draft",
      });
    }

    const missingTitle = !post.seo?.metaTitle?.trim();
    const missingDesc = !post.seo?.metaDescription?.trim();
    if (missingTitle || missingDesc) {
      healthIssues.push({
        id: `blog-seo-${post.slug}`,
        category: "Blog Post",
        name: post.title,
        problem:
          missingTitle && missingDesc
            ? "Missing SEO meta title and meta description."
            : missingTitle
              ? "Missing SEO meta title."
              : "Missing SEO meta description.",
        href,
        severity: "seo",
      });
    }
  }

  for (const page of store.pages) {
    const href = `/cms/pages/${page.slug}/edit`;

    if (page.status === "Draft") {
      healthIssues.push({
        id: `page-draft-${page.slug}`,
        category: "Page",
        name: page.title,
        problem: "Draft status — not visible on the public website.",
        href,
        severity: "draft",
      });
    }

    const missingTitle = !page.seo?.metaTitle?.trim();
    const missingDesc = !page.seo?.metaDescription?.trim();
    if (missingTitle || missingDesc) {
      healthIssues.push({
        id: `page-seo-${page.slug}`,
        category: "Page",
        name: page.title,
        problem:
          missingTitle && missingDesc
            ? "Missing SEO meta title and meta description."
            : missingTitle
              ? "Missing SEO meta title."
              : "Missing SEO meta description.",
        href,
        severity: "seo",
      });
    }
  }

  for (const banner of banners) {
    if (!banner.altText?.trim()) {
      healthIssues.push({
        id: `banner-alt-${banner.id}`,
        category: "Banner",
        name: banner.headline?.trim() || "Untitled Banner",
        problem: "Missing banner alt text.",
        href: "/cms/banners",
        severity: "alt",
      });
    }
  }

  for (const item of store.media) {
    if (!item.altText?.trim()) {
      healthIssues.push({
        id: `media-alt-${item.id}`,
        category: "Media",
        name: item.filename?.trim() || "Untitled Media",
        problem: "Missing image alt text.",
        href: "/cms/media",
        severity: "alt",
      });
    }
  }

  return (
    <div className="min-w-0 max-w-full space-y-6">
      {/* Welcome Header & Quick Actions */}
      <Card>
        <CardContent className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              01 / CMS Dashboard
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-text)] sm:text-3xl">
              Welcome, {greetingName}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--admin-text-muted)]">
              Manage public website pages, travel packages, blog articles, hero banners,
              media assets, and SEO metadata from one place.
            </p>
          </div>

          <div
            aria-label="Quick Actions"
            className="flex flex-wrap items-center gap-2.5 lg:justify-end"
          >
            <Link
              href="/cms/packages/new"
              className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-surface)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Travel Package
            </Link>
            <Link
              href="/cms/blog/new"
              className="inline-flex items-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-surface)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Blog Post
            </Link>
            <Link
              href="/cms/pages/home/edit"
              className="inline-flex items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3.5 py-2 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-surface)]"
            >
              Edit Homepage
            </Link>
            <Link
              href="/cms/banners"
              className="inline-flex items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3.5 py-2 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-surface)]"
            >
              Manage Banners
            </Link>
            <Link
              href="/cms/media"
              className="inline-flex items-center rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface-creme)] px-3.5 py-2 text-xs font-semibold text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--admin-surface)]"
            >
              Media Library
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Content Overview Stats */}
      <CmsDashboardStats
        packages={packageStats}
        blogPosts={blogStats}
        pages={pageStats}
        banners={bannerStats}
        media={mediaStats}
      />

      {/* Content & SEO Health */}
      <CmsContentHealthCard issues={healthIssues} />

      {/* Recent CMS Activity */}
      <CmsRecentActivityCard activity={store.activity} />
    </div>
  );
}
