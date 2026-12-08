import Link from "next/link";
import { HOME_PAGE_DATA } from "@/data/home";

export function BlogHighlightsSection() {
  const { blogHighlights } = HOME_PAGE_DATA;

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
          {blogHighlights.items.map((post) => (
            <article key={post.slug} className="flex flex-col justify-between border border-black p-6">
              <div>
                <div className="mb-4 flex h-36 items-center justify-center border border-black text-xs">
                  [Featured Image Placeholder: {post.title}]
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
          ))}
        </div>
      </div>
    </section>
  );
}
