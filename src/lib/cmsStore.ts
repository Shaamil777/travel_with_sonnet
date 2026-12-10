import { promises as fs } from "fs";
import path from "path";
import {
  CMS_INITIAL_BANNERS,
  CMS_INITIAL_MEDIA,
  CMS_PAGES,
  CMS_RECENT_ACTIVITY,
  type CmsActivityItem,
  type CmsBannerItem,
  type CmsMediaItem,
  type CmsPageItem,
} from "@/data/cms";
import { PACKAGES_PAGE_DATA, type TravelPackageItem } from "@/data/packages";
import {
  PACKAGE_DETAILS_PAGE_COPY,
  getPackageDetailBySlug,
  type ItineraryDay,
} from "@/data/package-details";
import { BLOG_PAGE_DATA, type BlogArticle, type BlogCategory } from "@/data/blog";
import { HOME_PAGE_DATA } from "@/data/home";
import { ABOUT_PAGE_DATA } from "@/data/about";
import { CONTACT_PAGE_DATA } from "@/data/contact";
import { SITE_DATA } from "@/data/site";
import type {
  AboutPageContent,
  ContactPageContent,
  HomePageContent,
  PageVersionSnapshot,
} from "@/types/cmsPage";

export type CmsPackageStatus =
  | "Draft"
  | "Published"
  | "Upcoming"
  | "Fully booked"
  | "Completed"
  | "Archived";

export interface StoredSeo {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
}

export interface StoredPage extends CmsPageItem {
  homeContent?: HomePageContent;
  aboutContent?: AboutPageContent;
  contactContent?: ContactPageContent;
  versions: PageVersionSnapshot[];
  seo: StoredSeo;
}

export interface StoredPackage {
  slug: string;
  title: string;
  destination: string;
  region: "Northeast India" | "Kerala" | "Other Indian Destinations";
  duration: string;
  category: string;
  categorySlug: string;
  isStrangersCamp: boolean;
  isFeatured: boolean;
  upcomingDeparture?: string;
  startingPrice: number | null;
  priceLabel: string;
  status: CmsPackageStatus;
  summary: string;
  groupType: string;
  overview: string[];
  itinerary: ItineraryDay[];
  gallery: { id: string; url: string; caption: string }[];
  inclusions: string[];
  exclusions: string[];
  importantInfo: string[];
  featuredImage: string;
  featuredImageAlt: string;
  tripLeader: { name: string; role: string; description: string };
  faqs: { question: string; answer: string }[];
  publishDate?: string;
  seo: StoredSeo;
  updatedAt: string;
}

export interface StoredBlogPost extends BlogArticle {
  status: "Draft" | "Published";
  featuredImage: string;
  featuredImageAlt: string;
  content: string;
  tags: string[];
  seo: StoredSeo;
  updatedAt: string;
}

export interface CmsStoreData {
  pages: StoredPage[];
  packages: StoredPackage[];
  blogPosts: StoredBlogPost[];
  banners: CmsBannerItem[];
  media: CmsMediaItem[];
  activity: CmsActivityItem[];
}

const STORE_PATH = path.join(process.cwd(), "data", "cms-store.json");

export function formatPriceLabel(price: number | null | undefined): string {
  if (typeof price === "number" && Number.isFinite(price) && price > 0) {
    return `₹${price.toLocaleString("en-IN")}`;
  }
  return "Enquire for pricing";
}

export function getCategoryTitleBySlug(categorySlug: string): string {
  return (
    HOME_PAGE_DATA.travelExperiences.items.find((c) => c.slug === categorySlug)?.title ??
    "Group Customised Trips"
  );
}

export function parseMarkdownToSections(
  content: string,
): { id: string; heading: string; paragraphs: string[] }[] {
  const lines = content.split(/\r?\n/);
  const sections: { id: string; heading: string; paragraphs: string[] }[] = [];
  let currentHeading = "Overview";
  let currentParagraphs: string[] = [];
  let buffer: string[] = [];

  const flushBuffer = () => {
    const joined = buffer.join(" ").trim();
    if (joined) currentParagraphs.push(joined);
    buffer = [];
  };

  const flushSection = () => {
    flushBuffer();
    if (currentParagraphs.length > 0) {
      const id =
        currentHeading
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `section-${sections.length + 1}`;
      sections.push({ id, heading: currentHeading, paragraphs: currentParagraphs });
    }
    currentParagraphs = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushSection();
      currentHeading = headingMatch[1].trim();
    } else if (line.trim() === "") {
      flushBuffer();
    } else {
      buffer.push(line.trim());
    }
  }
  flushSection();

  if (sections.length === 0 && content.trim()) {
    return [{ id: "overview", heading: "Overview", paragraphs: [content.trim()] }];
  }
  return sections;
}

export function buildDefaultHomeContent(): HomePageContent {
  return {
    hero: {
      eyebrow: HOME_PAGE_DATA.hero.eyebrow,
      headline: HOME_PAGE_DATA.hero.headline,
      supportingCopy: HOME_PAGE_DATA.hero.supportingCopy,
      primaryCtaLabel: HOME_PAGE_DATA.hero.primaryCta.label,
      primaryCtaHref: HOME_PAGE_DATA.hero.primaryCta.href,
      secondaryCtaLabel: HOME_PAGE_DATA.hero.secondaryCta.label,
      secondaryCtaHref: HOME_PAGE_DATA.hero.secondaryCta.href,
    },
    introduction: {
      heading: HOME_PAGE_DATA.introduction.heading,
      paragraphs: [...HOME_PAGE_DATA.introduction.paragraphs],
      pillars: HOME_PAGE_DATA.introduction.pillars.map((p) => ({ ...p })),
    },
    strangersCamps: {
      heading: HOME_PAGE_DATA.strangersCamps.heading,
      description: HOME_PAGE_DATA.strangersCamps.description,
      highlightsHeading: HOME_PAGE_DATA.strangersCamps.highlightsHeading,
      highlights: [...HOME_PAGE_DATA.strangersCamps.highlights],
      stepsHeading: HOME_PAGE_DATA.strangersCamps.stepsHeading,
      steps: HOME_PAGE_DATA.strangersCamps.steps.map((s) => ({ ...s })),
      primaryCtaLabel: HOME_PAGE_DATA.strangersCamps.primaryCta.label,
      primaryCtaHref: HOME_PAGE_DATA.strangersCamps.primaryCta.href,
      secondaryCtaLabel: HOME_PAGE_DATA.strangersCamps.secondaryCta.label,
      secondaryCtaHref: HOME_PAGE_DATA.strangersCamps.secondaryCta.href,
    },
    meetSonnet: {
      heading: HOME_PAGE_DATA.meetSonnet.heading,
      leadQuote: HOME_PAGE_DATA.meetSonnet.leadQuote,
      story: [...HOME_PAGE_DATA.meetSonnet.story],
      keyPoints: [...HOME_PAGE_DATA.meetSonnet.keyPoints],
      portraitImage: "",
      portraitAlt: HOME_PAGE_DATA.meetSonnet.portraitPlaceholder,
      ctaLabel: HOME_PAGE_DATA.meetSonnet.cta.label,
      ctaHref: HOME_PAGE_DATA.meetSonnet.cta.href,
    },
    whyTravelWithUs: {
      heading: HOME_PAGE_DATA.whyTravelWithUs.heading,
      reasons: HOME_PAGE_DATA.whyTravelWithUs.reasons.map((r) => ({ ...r })),
    },
    destinations: {
      heading: HOME_PAGE_DATA.destinations.heading,
      ctaLabel: HOME_PAGE_DATA.destinations.cta.label,
      ctaHref: HOME_PAGE_DATA.destinations.cta.href,
      groups: HOME_PAGE_DATA.destinations.groups.map((g) => ({
        region: g.region,
        description: g.description,
        places: g.places.map((p) => ({ ...p })),
      })),
    },
    testimonials: {
      heading: HOME_PAGE_DATA.testimonials.heading,
      items: SITE_DATA.testimonials.map((t) => ({ ...t })),
    },
    travelMoments: {
      heading: HOME_PAGE_DATA.travelMoments.heading,
      description: HOME_PAGE_DATA.travelMoments.description,
      items: HOME_PAGE_DATA.travelMoments.items.map((m) => ({ ...m })),
    },
    finalCta: {
      heading: SITE_DATA.finalCta.heading,
      description: SITE_DATA.finalCta.description,
      primaryCtaLabel: SITE_DATA.finalCta.primaryCta.label,
      primaryCtaHref: SITE_DATA.finalCta.primaryCta.href,
      secondaryCtaLabel: SITE_DATA.finalCta.secondaryCta.label,
      secondaryCtaHref: SITE_DATA.finalCta.secondaryCta.href,
      whatsappCtaLabel: SITE_DATA.finalCta.whatsappCta.label,
      whatsappCtaHref: SITE_DATA.finalCta.whatsappCta.href,
    },
  };
}

export function buildDefaultAboutContent(): AboutPageContent {
  return {
    brandIntro: {
      heading: ABOUT_PAGE_DATA.brandIntro.heading,
      centralIdea: ABOUT_PAGE_DATA.brandIntro.centralIdea,
      description: ABOUT_PAGE_DATA.brandIntro.description,
    },
    story: {
      heading: ABOUT_PAGE_DATA.story.heading,
      paragraphs: [...ABOUT_PAGE_DATA.story.paragraphs],
    },
    founder: {
      heading: ABOUT_PAGE_DATA.founder.heading,
      paragraphs: [...ABOUT_PAGE_DATA.founder.paragraphs],
      portraitImage: "",
      portraitAlt: ABOUT_PAGE_DATA.founder.portraitPlaceholder,
    },
    approach: {
      heading: ABOUT_PAGE_DATA.approach.heading,
      steps: ABOUT_PAGE_DATA.approach.steps.map((s) => ({ ...s })),
    },
    operations: {
      heading: ABOUT_PAGE_DATA.operations.heading,
      points: [...ABOUT_PAGE_DATA.operations.points],
    },
    philosophy: {
      heading: ABOUT_PAGE_DATA.philosophy.heading,
      pillars: ABOUT_PAGE_DATA.philosophy.pillars.map((p) => ({ ...p })),
    },
    milestone: {
      heading: ABOUT_PAGE_DATA.milestone.heading,
      metricTitle: ABOUT_PAGE_DATA.milestone.metricTitle,
      metricNote: ABOUT_PAGE_DATA.milestone.metricNote,
      highlights: [...ABOUT_PAGE_DATA.milestone.highlights],
    },
    testimonialsHeading: ABOUT_PAGE_DATA.testimonials.heading,
  };
}

export function buildDefaultContactContent(): ContactPageContent {
  return {
    intro: {
      heading: CONTACT_PAGE_DATA.intro.heading,
      description: CONTACT_PAGE_DATA.intro.description,
    },
    channels: {
      heading: CONTACT_PAGE_DATA.channels.heading,
      whatsappTitle: CONTACT_PAGE_DATA.channels.whatsapp.title,
      whatsappDescription: CONTACT_PAGE_DATA.channels.whatsapp.description,
      whatsappCtaLabel: CONTACT_PAGE_DATA.channels.whatsapp.ctaLabel,
      whatsappHref: SITE_DATA.whatsappHref,
      phoneTitle: CONTACT_PAGE_DATA.channels.phone.title,
      phoneNumber: SITE_DATA.phonePlaceholder,
      phoneNote: CONTACT_PAGE_DATA.channels.phone.note,
      emailTitle: CONTACT_PAGE_DATA.channels.email.title,
      emailAddress: SITE_DATA.emailPlaceholder,
      emailNote: CONTACT_PAGE_DATA.channels.email.note,
      locationTitle: CONTACT_PAGE_DATA.channels.locationAndSocial.title,
      locationText: SITE_DATA.locationPlaceholder,
      socialLinks: SITE_DATA.socialLinks.map((s) => ({ ...s })),
    },
    formSection: {
      heading: CONTACT_PAGE_DATA.formSection.heading,
      description: CONTACT_PAGE_DATA.formSection.description,
      submitLabel: CONTACT_PAGE_DATA.formSection.submitLabel,
    },
    mapSection: {
      heading: CONTACT_PAGE_DATA.mapSection.heading,
      mapHref: SITE_DATA.mapHref,
      serviceAreaNote: CONTACT_PAGE_DATA.mapSection.serviceAreaNote,
    },
  };
}

function hydratePageDefaults(page: StoredPage): StoredPage {
  const homeContent =
    page.slug === "home" ? (page.homeContent ?? buildDefaultHomeContent()) : page.homeContent;
  const aboutContent =
    page.slug === "about" ? (page.aboutContent ?? buildDefaultAboutContent()) : page.aboutContent;
  const contactContent =
    page.slug === "contact"
      ? (page.contactContent ?? buildDefaultContactContent())
      : page.contactContent;

  const versions: PageVersionSnapshot[] =
    Array.isArray(page.versions) && page.versions.length > 0
      ? page.versions
      : [
          {
            id: `v-${page.slug}-1`,
            versionNumber: 1,
            savedAt: page.lastUpdated,
            savedBy: "Admin (Sonnet)",
            status: page.status,
            note: "Initial baseline version",
            headline: page.headline,
            bodySummary: page.bodySummary,
            homeContent,
            aboutContent,
            contactContent,
            seo: page.seo,
          },
        ];

  return {
    ...page,
    homeContent,
    aboutContent,
    contactContent,
    versions,
  };
}

function buildInitialStore(): CmsStoreData {
  const nowDate = new Date().toISOString().slice(0, 10);

  const pages: StoredPage[] = CMS_PAGES.map((page) =>
    hydratePageDefaults({
      ...page,
      versions: [],
      seo: {
        metaTitle: page.metaTitle,
        metaDescription: page.metaDescription,
        metaKeywords: "",
        canonicalUrl: `https://${SITE_DATA.domain}${page.liveHref}`,
        ogTitle: page.metaTitle,
        ogDescription: page.metaDescription,
        ogImage: "",
      },
    }),
  );

  const packages: StoredPackage[] = PACKAGES_PAGE_DATA.packages.map((pkg: TravelPackageItem) => {
    const detail = getPackageDetailBySlug(pkg.slug)!;
    return {
      slug: detail.slug,
      title: detail.title,
      destination: detail.destination,
      region: detail.region,
      duration: detail.duration,
      category: detail.category,
      categorySlug: detail.categorySlug,
      isStrangersCamp: Boolean(detail.isStrangersCamp),
      isFeatured: Boolean(detail.isFeatured),
      upcomingDeparture: detail.upcomingDeparture,
      startingPrice: null,
      priceLabel: detail.priceLabel,
      status: detail.status,
      summary: detail.summary,
      groupType: detail.groupType,
      overview: detail.overview,
      itinerary: detail.itinerary,
      gallery: detail.gallery.map((g) => ({ ...g, url: "" })),
      inclusions: detail.inclusions,
      exclusions: detail.exclusions,
      importantInfo: detail.importantInfo,
      featuredImage: "",
      featuredImageAlt: `${detail.destination} travel package cover photo`,
      tripLeader: detail.tripLeader,
      faqs: detail.faqs,
      seo: {
        metaTitle: `${detail.title} | ${SITE_DATA.brandName}`,
        metaDescription: detail.summary,
        metaKeywords: `${detail.destination}, ${detail.category}`,
        canonicalUrl: `https://${SITE_DATA.domain}/packages/${detail.slug}`,
        ogTitle: detail.title,
        ogDescription: detail.summary,
        ogImage: "",
      },
      updatedAt: nowDate,
    };
  });

  const blogPosts: StoredBlogPost[] = BLOG_PAGE_DATA.articles.map((article) => ({
    ...article,
    status: "Published",
    featuredImage: "",
    featuredImageAlt: article.featuredImageCaption,
    content: article.sections
      .map((s) => `## ${s.heading}\n${s.paragraphs.join("\n\n")}`)
      .join("\n\n"),
    tags: [article.category, "India travel"],
    seo: {
      metaTitle: `${article.title} | ${SITE_DATA.brandName} Blog`,
      metaDescription: article.excerpt,
      metaKeywords: article.category,
      canonicalUrl: `https://${SITE_DATA.domain}/blog/${article.slug}`,
      ogTitle: article.title,
      ogDescription: article.excerpt,
      ogImage: "",
    },
    updatedAt: article.publishedDate,
  }));

  return {
    pages,
    packages,
    blogPosts,
    banners: CMS_INITIAL_BANNERS,
    media: CMS_INITIAL_MEDIA,
    activity: CMS_RECENT_ACTIVITY,
  };
}

export async function readCmsStore(): Promise<CmsStoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as CmsStoreData;
    return {
      ...parsed,
      pages: parsed.pages.map(hydratePageDefaults),
    };
  } catch {
    const initial = buildInitialStore();
    await writeCmsStore(initial);
    return initial;
  }
}

export async function writeCmsStore(store: CmsStoreData): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tempPath = `${STORE_PATH}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(store, null, 2), "utf-8");
  await fs.rename(tempPath, STORE_PATH);
}

export function appendActivity(
  store: CmsStoreData,
  action: string,
  target: string,
  actor = "Admin (Sonnet)",
): void {
  const entry: CmsActivityItem = {
    id: `act-${Date.now()}`,
    action,
    target,
    actor,
    timestamp: new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  };
  store.activity = [entry, ...store.activity].slice(0, 25);
}

export const PUBLIC_PACKAGE_STATUSES: CmsPackageStatus[] = [
  "Published",
  "Upcoming",
  "Fully booked",
  "Completed",
];

export async function getPublicPackages(): Promise<StoredPackage[]> {
  const store = await readCmsStore();
  return store.packages.filter((p) => PUBLIC_PACKAGE_STATUSES.includes(p.status));
}

export async function getPublicPackageBySlug(slug: string): Promise<StoredPackage | null> {
  const packages = await getPublicPackages();
  return packages.find((p) => p.slug === slug) ?? null;
}

export async function getPublicBlogPosts(): Promise<StoredBlogPost[]> {
  const store = await readCmsStore();
  return store.blogPosts.filter((b) => b.status === "Published");
}

export async function getPublicBlogBySlug(slug: string): Promise<StoredBlogPost | null> {
  const posts = await getPublicBlogPosts();
  return posts.find((b) => b.slug === slug) ?? null;
}

export async function getCmsPage(slug: "home" | "about" | "contact"): Promise<StoredPage | null> {
  const store = await readCmsStore();
  return store.pages.find((p) => p.slug === slug) ?? null;
}

export async function getActiveHeroBanners(): Promise<CmsBannerItem[]> {
  const store = await readCmsStore();
  return store.banners.filter((b) => b.active);
}

export function buildPackageDefaults(input: {
  title: string;
  destination: string;
  categorySlug: string;
  isStrangersCamp: boolean;
}) {
  const category = getCategoryTitleBySlug(input.categorySlug);
  return {
    category,
    groupType: input.isStrangersCamp
      ? `${category} (Open to Solo Travellers & Strangers Camp)`
      : category,
    tripLeader: PACKAGE_DETAILS_PAGE_COPY.defaultTripLeader,
    faqs: [
      {
        question: `What is the price for ${input.title}?`,
        answer:
          "Pricing depends on travel season, group size, and stay preferences. Submit an enquiry below or message on WhatsApp to receive a clear, personalised quotation.",
      },
      {
        question: "Can this itinerary be customised for my group?",
        answer:
          "Yes. Private family, college, corporate, and friend groups can customise dates, pacing, and inclusions directly with Sonnet.",
      },
    ],
  };
}

export type { BlogCategory };
