import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_ARTICLE_PAGE_COPY } from "@/data/blog-article";
import { SITE_DATA } from "@/data/site";
import {
  getPublicBlogBySlug,
  getPublicBlogPosts,
  getPublicPackages,
} from "@/lib/cmsStore";
import { FinalCtaSection } from "@/components/public/shared/FinalCtaSection";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicBlogBySlug(slug);

  if (!article) {
    return { title: BLOG_ARTICLE_PAGE_COPY.notFoundTitle };
  }

  return {
    title: article.seo.metaTitle || `${article.title} | ${SITE_DATA.brandName} Blog`,
    description: article.seo.metaDescription || article.excerpt,
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, allArticles, allPackages] = await Promise.all([
    getPublicBlogBySlug(slug),
    getPublicBlogPosts(),
    getPublicPackages(),
  ]);

  if (!article) {
    notFound();
  }

  const { sections } = BLOG_ARTICLE_PAGE_COPY;
  const currentIndex = allArticles.findIndex((a) => a.slug === article.slug);
  const prevArticle = currentIndex > 0 ? allArticles[currentIndex - 1] : null;
  const nextArticle =
    currentIndex >= 0 && currentIndex < allArticles.length - 1
      ? allArticles[currentIndex + 1]
      : null;
  const relatedPackages = allPackages.filter((pkg) =>
    article.relatedPackageSlugs.includes(pkg.slug),
  );
  const relatedArticles = allArticles.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <article className="bg-white text-black">
      {/* 01 / SEO Title and Introduction */}
      <section aria-labelledby="article-title-heading" className="border-b border-black">
        <div className="mx-auto max-w-4xl px-6 py-16">
          <p className="mb-3 text-xs">
            <Link href="/" className="underline">
              Home
            </Link>{" "}
            /{" "}
            <Link href="/blog" className="underline">
              Blog
            </Link>{" "}
            / <span>{article.title}</span>
          </p>
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.intro.label}</p>
          <div className="mb-3 flex flex-wrap gap-3 text-xs">
            <Link
              href={`/blog?category=${encodeURIComponent(article.category)}`}
              className="border border-black px-2 py-0.5 hover:underline"
            >
              {article.category}
            </Link>
            <span>By {article.author}</span>
            <span>Published: {article.publishedDate}</span>
            <span>{article.readTime}</span>
          </div>
          <h1 id="article-title-heading" className="mb-4 text-4xl font-bold leading-tight">
            {article.title}
          </h1>
          <p className="text-base leading-relaxed">{article.introduction}</p>
        </div>
      </section>

      {/* 02 / Featured Image */}
      <section className="border-b border-black">
        <div className="mx-auto max-w-4xl px-6 py-10">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.featuredImage.label}</p>
          <figure className="border border-black p-4">
            <div className="flex h-64 items-center justify-center overflow-hidden border border-black text-center text-sm">
              {article.featuredImage?.startsWith("/uploads/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={article.featuredImage}
                  alt={article.featuredImageAlt}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>[Featured Image Placeholder: {article.featuredImageCaption}]</span>
              )}
            </div>
            <figcaption className="mt-2 text-xs">{article.featuredImageCaption}</figcaption>
          </figure>
        </div>
      </section>

      {/* 03 / Table of Contents */}
      <section aria-labelledby="toc-heading" className="border-b border-black">
        <div className="mx-auto max-w-4xl px-6 py-10">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.toc.label}</p>
          <div className="border border-black p-5">
            <h2 id="toc-heading" className="mb-3 text-base font-bold">
              {sections.toc.heading}
            </h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {article.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="underline">
                    {section.heading}
                  </a>
                </li>
              ))}
              <li>
                <a href="#practical-tips" className="underline">
                  {sections.toc.practicalTipsLinkLabel}
                </a>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 04 / Main Article with Structured Headings */}
      <section className="border-b border-black">
        <div className="mx-auto max-w-4xl space-y-10 px-6 py-14">
          <p className="text-xs uppercase tracking-wider">{sections.mainContent.label}</p>
          {article.sections.map((section) => (
            <div key={section.id} id={section.id} className="space-y-3">
              <h2 className="text-2xl font-bold">{section.heading}</h2>
              {section.paragraphs.map((p, idx) => (
                <p key={idx} className="text-sm leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 05 / Supporting Photographs */}
      <section aria-labelledby="supporting-photos-heading" className="border-b border-black">
        <div className="mx-auto max-w-4xl px-6 py-12">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.supportingPhotos.label}</p>
          <h2 id="supporting-photos-heading" className="mb-6 text-2xl font-bold">
            {sections.supportingPhotos.heading}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {article.supportingPhotos.map((caption) => (
              <figure key={caption} className="border border-black p-3">
                <div className="flex h-40 items-center justify-center border border-black text-center text-xs">
                  [Supporting Photo Placeholder]
                </div>
                <figcaption className="mt-2 text-xs">{caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 06 / Travel Information & Practical Tips */}
      <section
        id="practical-tips"
        aria-labelledby="practical-tips-heading"
        className="border-b border-black"
      >
        <div className="mx-auto max-w-4xl px-6 py-12">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.practicalTips.label}</p>
          <h2 id="practical-tips-heading" className="mb-4 text-2xl font-bold">
            {sections.practicalTips.heading}
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
            {article.practicalTips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 07 / Related Packages */}
      <section aria-labelledby="related-packages-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.relatedPackages.label}</p>
          <h2 id="related-packages-heading" className="mb-6 text-2xl font-bold">
            {sections.relatedPackages.heading}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {relatedPackages.map((pkg) => (
              <div key={pkg.slug} className="flex flex-col justify-between border border-black p-5">
                <div>
                  <p className="text-xs uppercase">
                    {pkg.destination} · {pkg.duration}
                  </p>
                  <h3 className="mt-1 text-lg font-bold">{pkg.title}</h3>
                  <p className="mt-2 text-sm">{pkg.summary}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-black pt-3 text-xs">
                  <span>{pkg.priceLabel}</span>
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="border border-black px-3 py-1.5 font-bold"
                  >
                    {sections.relatedPackages.ctaLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 08 / Related Articles */}
      <section aria-labelledby="related-articles-heading" className="border-b border-black">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="mb-2 text-xs uppercase tracking-wider">{sections.relatedArticles.label}</p>
          <h2 id="related-articles-heading" className="mb-6 text-2xl font-bold">
            {sections.relatedArticles.heading}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {relatedArticles.map((related) => (
              <div key={related.slug} className="flex flex-col justify-between border border-black p-5">
                <div>
                  <p className="text-xs uppercase">{related.category}</p>
                  <h3 className="mt-1 text-base font-bold">{related.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed">{related.excerpt}</p>
                </div>
                <div className="mt-4 pt-2">
                  <Link
                    href={`/blog/${related.slug}`}
                    className="inline-block border border-black px-3 py-1.5 text-xs font-medium"
                  >
                    {sections.relatedArticles.ctaLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 09 / Enquiry CTA */}
      <FinalCtaSection sectionLabel={sections.enquiryCta.label} />

      {/* Previous / All Articles / Next Navigation */}
      <nav aria-label="Article pagination" className="border-t border-black">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm">
          <div>
            {prevArticle ? (
              <Link
                href={`/blog/${prevArticle.slug}`}
                className="inline-block border border-black px-4 py-2"
              >
                ← Previous: {prevArticle.title}
              </Link>
            ) : (
              <span className="inline-block border border-black px-4 py-2 opacity-40">
                ← No Previous Article
              </span>
            )}
          </div>

          <Link href="/blog" className="border border-black px-4 py-2 font-bold">
            All Articles
          </Link>

          <div>
            {nextArticle ? (
              <Link
                href={`/blog/${nextArticle.slug}`}
                className="inline-block border border-black px-4 py-2"
              >
                Next: {nextArticle.title} →
              </Link>
            ) : (
              <span className="inline-block border border-black px-4 py-2 opacity-40">
                No Next Article →
              </span>
            )}
          </div>
        </div>
      </nav>
    </article>
  );
}
