import type { Metadata } from "next";
import Link from "next/link";
import { readCmsStore } from "@/lib/cmsStore";
import { CmsBlogList } from "@/components/cms/CmsBlogList";

export const instant = false;

export const metadata: Metadata = {
  title: "Blog Management | CMS — Travel with Sonnet",
};

export default async function CmsBlogPage() {
  const store = await readCmsStore();

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">04 / Blog Management</p>
          <h1 className="mt-1 text-2xl font-bold">Blog Posts</h1>
          <p className="mt-1 text-sm">
            Create, edit, categorise, schedule, and publish SEO destination guides and travel
            articles.
          </p>
        </div>
        <Link href="/cms/blog/new" className="border border-black px-4 py-2 text-sm font-bold">
          + Add Blog Post
        </Link>
      </div>

      <CmsBlogList initialPosts={store.blogPosts} />
    </div>
  );
}
