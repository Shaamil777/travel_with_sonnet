"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BLOG_CATEGORIES, BLOG_PAGE_DATA } from "@/data/blog";
import type { StoredBlogPost } from "@/lib/cmsStore";

export function BlogFilterGrid({ initialPosts }: { initialPosts?: StoredBlogPost[] }) {
  const { grid } = BLOG_PAGE_DATA;
  const articles = initialPosts ?? BLOG_PAGE_DATA.articles;
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const selectedCategory = searchParams.get("category") ?? "All";
  const searchQuery = searchParams.get("search") ?? "";

  const updateUrlParams = (next: { category?: string; search?: string }) => {
    const params = new URLSearchParams();
    const cat = next.category ?? selectedCategory;
    const q = next.search ?? searchQuery;

    if (cat && cat !== "All") params.set("category", cat);
    if (q.trim()) params.set("search", q.trim());

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      if (selectedCategory !== "All" && article.category !== selectedCategory) return false;
      if (q) {
        const text = `${article.title} ${article.category} ${article.excerpt}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [articles, selectedCategory, searchQuery]);

  return (
    <section aria-labelledby="blog-articles-heading" className="border-b border-black bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-2 text-xs uppercase tracking-wider">{grid.sectionLabel}</p>
        <h2 id="blog-articles-heading" className="mb-6 text-3xl font-bold">
          {grid.heading}
        </h2>

        <div className="mb-8 space-y-4 border border-black p-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateUrlParams({ category: "All" })}
              className={`border border-black px-3 py-1.5 text-xs ${
                selectedCategory === "All" ? "font-bold underline" : ""
              }`}
            >
              {grid.allCategoriesLabel}
            </button>
            {BLOG_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => updateUrlParams({ category })}
                className={`border border-black px-3 py-1.5 text-xs ${
                  selectedCategory === category ? "font-bold underline" : ""
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black pt-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => updateUrlParams({ search: e.target.value })}
              placeholder={grid.searchPlaceholder}
              aria-label="Search blog articles"
              className="w-full max-w-md border border-black bg-white px-3 py-2 text-sm text-black"
            />
            <span className="text-xs">
              Showing <strong>{filteredArticles.length}</strong> of {articles.length} articles
            </span>
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="border border-black p-8 text-center text-sm">
            <p className="mb-3 font-bold">{grid.emptyStateTitle}</p>
            <button
              type="button"
              onClick={() => router.replace(pathname, { scroll: false })}
              className="border border-black px-4 py-2 text-xs font-medium"
            >
              {grid.emptyStateButton}
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredArticles.map((article) => {
              const imgSrc =
                "featuredImage" in article && typeof article.featuredImage === "string"
                  ? article.featuredImage
                  : "";
              const imgAlt =
                "featuredImageAlt" in article && typeof article.featuredImageAlt === "string"
                  ? article.featuredImageAlt
                  : article.featuredImageCaption;

              return (
              <article
                key={article.slug}
                className="flex flex-col justify-between border border-black p-6"
              >
                <div>
                  <div className="mb-4 flex h-40 items-center justify-center overflow-hidden border border-black text-center text-xs">
                    {imgSrc.startsWith("/uploads/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgSrc}
                        alt={imgAlt}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>[Featured Image Placeholder: {article.featuredImageCaption}]</span>
                    )}
                  </div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="border border-black px-2 py-0.5">{article.category}</span>
                    <span>
                      {article.publishedDate} · {article.readTime}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold">{article.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed">{article.excerpt}</p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-black pt-4 text-xs">
                  <span>By {article.author}</span>
                  <Link
                    href={`/blog/${article.slug}`}
                    className="border border-black px-4 py-2 font-bold"
                  >
                    {grid.readArticleLabel}
                  </Link>
                </div>
              </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
