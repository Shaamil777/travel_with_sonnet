import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getCmsPackageBySlug } from "@/lib/cmsDb";
import { PackageEditorForm } from "@/components/cms/PackageEditorForm";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getCmsPackageBySlug(slug);
  return { title: pkg ? `Edit ${pkg.title} | CMS` : "Package Not Found | CMS" };
}

export default async function CmsEditPackagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pkg = await getCmsPackageBySlug(slug);

  if (!pkg) {
    notFound();
  }

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--admin-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--admin-text-muted)]">
            <Link href="/cms" className="hover:text-[var(--admin-primary)] hover:underline">
              CMS
            </Link>
            <span>/</span>
            <Link
              href="/cms/packages"
              className="hover:text-[var(--admin-primary)] hover:underline"
            >
              Packages
            </Link>
            <span>/</span>
            <span className="truncate font-medium text-[var(--admin-text)]">{pkg.title}</span>
          </p>
          <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Edit Package: {pkg.title}
          </h1>
          <p className="mt-1 text-xs text-[var(--admin-text-muted)]">
            Slug: <code className="rounded bg-[var(--admin-surface-creme)] px-1.5 py-0.5">{pkg.slug}</code>{" "}
            · Last updated {pkg.updatedAt}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {pkg.status !== "Draft" && pkg.status !== "Archived" && (
            <Link
              href={`/packages/${pkg.slug}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-primary)] bg-[var(--admin-primary-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white sm:flex-initial"
            >
              View Live
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          <Link
            href="/cms/packages"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3.5 py-2 text-xs font-medium text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] sm:flex-initial"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Packages
          </Link>
        </div>
      </div>

      <PackageEditorForm initial={pkg} />
    </div>
  );
}
