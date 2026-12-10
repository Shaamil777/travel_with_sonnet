import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";
import type { StoredBlogPost } from "@/lib/cmsStore";

export function BlogHighlightsSection({ posts }: { posts?: StoredBlogPost[] }) {
  const { blogHighlights } = HOME_PAGE_DATA;
  const items = posts ? posts.slice(0, 4) : blogHighlights.items;

  return (
    <section
      aria-labelledby="blog-highlights-heading"
      className="border-b border-black bg-white text-black"
    >
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs uppercase tracking-wider">{blogHighlights.sectionLabel}</p>
            <h2 id="blog-highlights-heading" className="text-3xl font-bold">
              {blogHighlights.heading}
            </h2>
          </div>
          <Link
            href={blogHighlights.cta.href}
            className="border border-black px-4 py-2 text-sm font-medium"
          >
            {blogHighlights.cta.label}
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {items.map((post) => {
            const imgSrc =
              "featuredImage" in post && typeof post.featuredImage === "string"
                ? post.featuredImage
                : "";
            const imgAlt =
              "featuredImageAlt" in post && typeof post.featuredImageAlt === "string"
                ? post.featuredImageAlt
                : post.title;

            return (
            <article key={post.slug} className="flex flex-col justify-between border border-black p-6">
              <div>
                <div className="mb-4 flex h-36 items-center justify-center overflow-hidden border border-black text-xs">
                  {imgSrc.startsWith("/uploads/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgSrc}
                      alt={imgAlt}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>[Featured Image Placeholder: {post.title}]</span>
                  )}
                </div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <Link
                    href={`/blog?category=${encodeURIComponent(post.category)}`}
                    className="border border-black px-2 py-0.5 hover:underline"
                  >
                    {post.category}
                  </Link>
                  <span>{post.readTime}</span>
                </div>
                <h3 className="text-xl font-bold">{post.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{post.excerpt}</p>
              </div>
              <div className="mt-5 pt-2">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-block border border-black px-4 py-2 text-xs font-medium"
                >
                  {blogHighlights.cardCtaLabel}
                </Link>
              </div>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
