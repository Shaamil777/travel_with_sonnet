import type { Metadata } from "next";
import Link from "next/link";
import { readCmsStore } from "@/lib/cmsStore";
import { BlogEditorForm } from "@/components/cms/BlogEditorForm";

export const instant = false;

export const metadata: Metadata = {
  title: "New Blog Post | CMS — Travel with Sonnet",
};

export default async function CmsNewBlogPage() {
  const store = await readCmsStore();
  const availablePackages = store.packages.map((p) => ({ slug: p.slug, title: p.title }));

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs">
            <Link href="/cms" className="underline">
              CMS
            </Link>{" "}
            /{" "}
            <Link href="/cms/blog" className="underline">
              Blog
            </Link>{" "}
            / <span>New Post</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Add New Blog Post</h1>
        </div>
        <Link href="/cms/blog" className="border border-black px-3 py-1.5 text-xs">
          ← Back to Blog Posts
        </Link>
      </div>

      <BlogEditorForm availablePackages={availablePackages} />
    </div>
  );
}
