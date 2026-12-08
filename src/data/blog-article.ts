import { BLOG_PAGE_DATA, type BlogArticle } from "@/data/blog";

export const BLOG_ARTICLE_PAGE_COPY = {
  notFoundTitle: "Article Not Found | Travel with Sonnet",
  sections: {
    intro: { label: "01 / SEO Title & Introduction" },
    featuredImage: { label: "02 / Featured Image" },
    toc: {
      label: "03 / Table of Contents",
      heading: "In This Article",
      practicalTipsLinkLabel: "Travel Information & Practical Tips",
    },
    mainContent: { label: "04 / Main Article Content" },
    supportingPhotos: {
      label: "05 / Supporting Photographs",
      heading: "Photographs From the Route",
    },
    practicalTips: {
      label: "06 / Travel Information & Practical Tips",
      heading: "Practical Tips Before You Go",
    },
    relatedPackages: {
      label: "07 / Related Packages",
      heading: "Journeys Related to This Guide",
      ctaLabel: "View Details",
    },
    relatedArticles: {
      label: "08 / Related Articles",
      heading: "Continue Reading",
      ctaLabel: "Read Article",
    },
    enquiryCta: { label: "09 / Enquiry CTA" },
  },
};

export function getBlogArticleBySlug(slug: string): BlogArticle | null {
  return BLOG_PAGE_DATA.articles.find((article) => article.slug === slug) ?? null;
}
