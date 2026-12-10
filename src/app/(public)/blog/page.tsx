import { Suspense } from "react";
import type { Metadata } from "next";
import { BLOG_PAGE_DATA } from "@/data/blog";
import { getPublicBlogPosts } from "@/lib/cmsStore";
import { BlogFilterGrid } from "@/components/public/blog/BlogFilterGrid";
import { FinalCtaSection } from "@/components/public/shared/FinalCtaSection";

export const instant = false;

export const metadata: Metadata = {
  title: BLOG_PAGE_DATA.metadata.title,
  description: BLOG_PAGE_DATA.metadata.description,
};

export default async function BlogListingPage() {
  const { intro, finalCtaSectionLabel } = BLOG_PAGE_DATA;
  const posts = await getPublicBlogPosts();

  return (
    <div className="bg-white text-black">
      {/* 01 / Blog Introduction */}
      <section aria-labelledby="blog-intro-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <p className="mb-2 text-xs uppercase tracking-wider">{intro.sectionLabel}</p>
          <h1 id="blog-intro-heading" className="mb-4 max-w-3xl text-4xl font-bold">
            {intro.heading}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed">{intro.description}</p>
        </div>
      </section>

      {/* 02 / Categories & Articles */}
      <Suspense
        fallback={
          <section className="border-b border-black bg-white text-black">
            <div className="mx-auto max-w-6xl px-6 py-16 text-sm">Loading articles...</div>
          </section>
        }
      >
        <BlogFilterGrid initialPosts={posts} />
      </Suspense>

      {/* 03 / Final Enquiry CTA */}
      <FinalCtaSection sectionLabel={finalCtaSectionLabel} />
    </div>
  );
}
