import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readCmsStore } from "@/lib/cmsStore";
import { PackageEditorForm } from "@/components/cms/PackageEditorForm";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await readCmsStore();
  const pkg = store.packages.find((p) => p.slug === slug);
  return { title: pkg ? `Edit ${pkg.title} | CMS` : "Package Not Found | CMS" };
}

export default async function CmsEditPackagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await readCmsStore();
  const pkg = store.packages.find((p) => p.slug === slug);

  if (!pkg) {
    notFound();
  }

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs">
            <Link href="/cms" className="underline">
              CMS
            </Link>{" "}
            /{" "}
            <Link href="/cms/packages" className="underline">
              Packages
            </Link>{" "}
            / <span>Edit {pkg.title}</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Edit Package: {pkg.title}</h1>
        </div>
        <div className="flex gap-2 text-xs">
          {pkg.status !== "Draft" && pkg.status !== "Archived" && (
            <Link href={`/packages/${pkg.slug}`} className="border border-black px-3 py-1.5">
              View Live →
            </Link>
          )}
          <Link href="/cms/packages" className="border border-black px-3 py-1.5">
            ← Back to Packages
          </Link>
        </div>
      </div>

      <PackageEditorForm initial={pkg} />
    </div>
  );
}
