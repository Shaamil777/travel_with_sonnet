import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readCmsStore } from "@/lib/cmsStore";
import { PageEditorForm } from "@/components/cms/PageEditorForm";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await readCmsStore();
  const page = store.pages.find((p) => p.slug === slug);
  return {
    title: page ? `Edit ${page.title} | CMS` : "Page Not Found | CMS",
  };
}

export default async function CmsPageEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await readCmsStore();
  const page = store.pages.find((p) => p.slug === slug);

  if (!page) {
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
            <Link href="/cms/pages" className="underline">
              Pages
            </Link>{" "}
            / <span>Edit {page.title}</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Edit {page.title}</h1>
          <p className="mt-1 text-xs">{page.editableScope}</p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link href={page.liveHref} className="border border-black px-3 py-1.5">
            View Live →
          </Link>
          <Link href="/cms/pages" className="border border-black px-3 py-1.5">
            ← Back to Pages
          </Link>
        </div>
      </div>

      <Suspense fallback={<div className="border border-black p-6 text-sm">Loading editor...</div>}>
        <PageEditorForm page={page} />
      </Suspense>
    </div>
  );
}
