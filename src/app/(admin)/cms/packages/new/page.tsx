import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PackageEditorForm } from "@/components/cms/PackageEditorForm";

export const instant = false;

export const metadata: Metadata = {
  title: "New Travel Package | CMS — Travel with Sonnet",
};

export default function CmsNewPackagePage() {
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
            <span className="font-medium text-[var(--admin-text)]">New Package</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--admin-text)]">
            Add New Travel Package
          </h1>
          <p className="mt-1 text-sm text-[var(--admin-text-muted)]">
            Fill in itinerary details, inclusions, media, and SEO metadata to publish to the site.
          </p>
        </div>
        <Link
          href="/cms/packages"
          className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3.5 py-2 text-xs font-medium text-[var(--admin-text)] shadow-[var(--admin-shadow-sm)] transition-colors hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] hover:text-[var(--admin-primary)] sm:w-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Packages
        </Link>
      </div>

      <PackageEditorForm />
    </div>
  );
}
