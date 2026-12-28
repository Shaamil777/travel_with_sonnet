import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readCmsStore } from "@/lib/cmsStore";
import { listCmsPackages } from "@/lib/cmsDb";
import { BlogEditorForm } from "@/components/cms/BlogEditorForm";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await readCmsStore();
  const article = store.blogPosts.find((p) => p.slug === slug);
  return { title: article ? `Edit ${article.title} | CMS` : "Article Not Found | CMS" };
}

export default async function CmsEditBlogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [store, packages] = await Promise.all([readCmsStore(), listCmsPackages()]);
  const article = store.blogPosts.find((p) => p.slug === slug);

  if (!article) {
    notFound();
  }

  const availablePackages = packages.map((p) => ({ slug: p.slug, title: p.title }));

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
            / <span>Edit {article.title}</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Edit Blog Post: {article.title}</h1>
        </div>
        <div className="flex gap-2 text-xs">
          {article.status === "Published" && (
            <Link href={`/blog/${article.slug}`} className="border border-black px-3 py-1.5">
              View Live →
            </Link>
          )}
          <Link href="/cms/blog" className="border border-black px-3 py-1.5">
            ← Back to Blog Posts
          </Link>
        </div>
      </div>

      <BlogEditorForm initial={article} availablePackages={availablePackages} />
    </div>
  );
}
