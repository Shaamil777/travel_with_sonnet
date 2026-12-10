import { z } from "zod";
import { BLOG_CATEGORIES } from "@/data/blog";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const seoSchema = z.object({
  metaTitle: z.string().trim().max(120, "Meta title must be 120 characters or fewer").default(""),
  metaDescription: z
    .string()
    .trim()
    .max(300, "Meta description must be 300 characters or fewer")
    .default(""),
  metaKeywords: z.string().trim().max(300, "Keywords too long").default(""),
  canonicalUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/"),
      "Canonical URL must start with https://, http://, or /",
    )
    .default(""),
  ogTitle: z.string().trim().max(120, "OG title too long").default(""),
  ogDescription: z.string().trim().max(300, "OG description too long").default(""),
  ogImage: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/"),
      "OG image must be a valid URL or /path",
    )
    .default(""),
});

const urlOrPathSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
    "Must be a valid URL (https://...) or relative path (/...)",
  );

export const homePageContentSchema = z.object({
  hero: z.object({
    eyebrow: z.string().trim().min(2, "Hero eyebrow is required").max(160),
    headline: z.string().trim().min(3, "Hero headline must be at least 3 characters").max(200),
    supportingCopy: z.string().trim().min(10, "Hero supporting copy must be at least 10 characters").max(800),
    primaryCtaLabel: z.string().trim().min(2, "Primary CTA label is required").max(60),
    primaryCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "Primary CTA link is required"),
    secondaryCtaLabel: z.string().trim().min(2, "Secondary CTA label is required").max(60),
    secondaryCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "Secondary CTA link is required"),
  }),
  introduction: z.object({
    heading: z.string().trim().min(3, "Introduction heading is required").max(200),
    paragraphs: z.array(z.string().trim().min(5, "Paragraph too short")).min(1, "At least 1 intro paragraph is required"),
    pillars: z
      .array(
        z.object({
          title: z.string().trim().min(2, "Pillar title is required").max(100),
          description: z.string().trim().min(5, "Pillar description is required").max(300),
        }),
      )
      .min(1, "Add at least 1 brand pillar"),
  }),
  strangersCamps: z.object({
    heading: z.string().trim().min(3, "Strangers Camps heading is required").max(200),
    description: z.string().trim().min(10, "Strangers Camps description is required").max(800),
    highlightsHeading: z.string().trim().min(2, "Highlights heading is required").max(120),
    highlights: z.array(z.string().trim().min(3)).min(1, "Add at least 1 highlight"),
    stepsHeading: z.string().trim().min(2, "Steps heading is required").max(120),
    steps: z
      .array(
        z.object({
          step: z.string().trim().min(1),
          title: z.string().trim().min(2, "Step title is required"),
          detail: z.string().trim().min(5, "Step detail is required"),
        }),
      )
      .min(1, "Add at least 1 step"),
    primaryCtaLabel: z.string().trim().min(2).max(60),
    primaryCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "CTA link is required"),
    secondaryCtaLabel: z.string().trim().min(2).max(60),
    secondaryCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "CTA link is required"),
  }),
  meetSonnet: z.object({
    heading: z.string().trim().min(3, "Meet Sonnet heading is required").max(160),
    leadQuote: z.string().trim().min(5, "Lead quote is required").max(300),
    story: z.array(z.string().trim().min(5)).min(1, "Add at least 1 story paragraph"),
    keyPoints: z.array(z.string().trim().min(3)).min(1, "Add at least 1 key point"),
    portraitImage: urlOrPathSchema.default(""),
    portraitAlt: z.string().trim().min(3, "Founder portrait alt text is mandatory (min 3 chars)").max(200),
    ctaLabel: z.string().trim().min(2).max(60),
    ctaHref: urlOrPathSchema.refine((v) => v.length > 0, "CTA link is required"),
  }),
  whyTravelWithUs: z.object({
    heading: z.string().trim().min(3, "Why Travel With Us heading is required").max(160),
    reasons: z
      .array(
        z.object({
          title: z.string().trim().min(2, "Reason title is required"),
          description: z.string().trim().min(5, "Reason description is required"),
        }),
      )
      .min(1, "Add at least 1 reason"),
  }),
  destinations: z.object({
    heading: z.string().trim().min(3, "Destinations heading is required").max(160),
    ctaLabel: z.string().trim().min(2).max(60),
    ctaHref: urlOrPathSchema.refine((v) => v.length > 0, "CTA link is required"),
    groups: z
      .array(
        z.object({
          region: z.string().trim().min(2, "Region name is required"),
          description: z.string().trim().min(5, "Region description is required"),
          places: z
            .array(
              z.object({
                name: z.string().trim().min(2, "Place name is required"),
                highlight: z.string().trim().min(3, "Place highlight is required"),
              }),
            )
            .min(1, "Add at least 1 place"),
        }),
      )
      .min(1, "Add at least 1 destination region"),
  }),
  testimonials: z.object({
    heading: z.string().trim().min(3, "Testimonials heading is required").max(160),
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          customerName: z.string().trim().min(2, "Customer name is required"),
          tripReference: z.string().trim().min(2, "Trip reference is required"),
          review: z.string().trim().min(10, "Review text must be at least 10 characters"),
        }),
      )
      .min(1, "Add at least 1 testimonial"),
  }),
  travelMoments: z.object({
    heading: z.string().trim().min(3, "Travel Moments heading is required").max(160),
    description: z.string().trim().min(5, "Description is required").max(500),
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          type: z.enum(["Photo", "Video"]),
          title: z.string().trim().min(2, "Moment title is required"),
          location: z.string().trim().min(2, "Location is required"),
        }),
      )
      .min(1, "Add at least 1 travel moment"),
  }),
  finalCta: z.object({
    heading: z.string().trim().min(3, "Final CTA heading is required").max(160),
    description: z.string().trim().min(10, "Final CTA description is required").max(600),
    primaryCtaLabel: z.string().trim().min(2).max(60),
    primaryCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "CTA link is required"),
    secondaryCtaLabel: z.string().trim().min(2).max(60),
    secondaryCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "CTA link is required"),
    whatsappCtaLabel: z.string().trim().min(2).max(60),
    whatsappCtaHref: urlOrPathSchema.refine((v) => v.length > 0, "WhatsApp link is required"),
  }),
});

export const aboutPageContentSchema = z.object({
  brandIntro: z.object({
    heading: z.string().trim().min(3, "Brand intro heading is required").max(200),
    centralIdea: z.string().trim().min(5, "Central idea quote is required").max(300),
    description: z.string().trim().min(10, "Description is required").max(1500),
  }),
  story: z.object({
    heading: z.string().trim().min(3, "Story heading is required").max(160),
    paragraphs: z.array(z.string().trim().min(5)).min(1, "Add at least 1 story paragraph"),
  }),
  founder: z.object({
    heading: z.string().trim().min(3, "Founder heading is required").max(160),
    paragraphs: z.array(z.string().trim().min(5)).min(1, "Add at least 1 founder paragraph"),
    portraitImage: urlOrPathSchema.default(""),
    portraitAlt: z.string().trim().min(3, "Founder portrait alt text is mandatory (min 3 chars)").max(200),
  }),
  approach: z.object({
    heading: z.string().trim().min(3, "Approach heading is required").max(160),
    steps: z
      .array(
        z.object({
          title: z.string().trim().min(2, "Step title is required"),
          detail: z.string().trim().min(5, "Step detail is required"),
        }),
      )
      .min(1, "Add at least 1 approach step"),
  }),
  operations: z.object({
    heading: z.string().trim().min(3, "Operations heading is required").max(160),
    points: z.array(z.string().trim().min(5)).min(1, "Add at least 1 operations point"),
  }),
  philosophy: z.object({
    heading: z.string().trim().min(3, "Philosophy heading is required").max(160),
    pillars: z
      .array(
        z.object({
          title: z.string().trim().min(2, "Pillar title is required"),
          detail: z.string().trim().min(5, "Pillar detail is required"),
        }),
      )
      .min(1, "Add at least 1 philosophy pillar"),
  }),
  milestone: z.object({
    heading: z.string().trim().min(3, "Milestone heading is required").max(160),
    metricTitle: z.string().trim().min(2, "Metric title is required").max(160),
    metricNote: z.string().trim().min(5, "Metric note is required").max(500),
    highlights: z.array(z.string().trim().min(3)).min(1, "Add at least 1 milestone highlight"),
  }),
  testimonialsHeading: z.string().trim().min(3, "Testimonials heading is required").max(160),
});

export const contactPageContentSchema = z.object({
  intro: z.object({
    heading: z.string().trim().min(3, "Intro heading is required").max(200),
    description: z.string().trim().min(10, "Intro description is required").max(1000),
  }),
  channels: z.object({
    heading: z.string().trim().min(3, "Channels heading is required").max(160),
    whatsappTitle: z.string().trim().min(2).max(80),
    whatsappDescription: z.string().trim().min(5).max(300),
    whatsappCtaLabel: z.string().trim().min(2).max(60),
    whatsappHref: z
      .string()
      .trim()
      .refine(
        (val) => val.startsWith("https://wa.me/") || val.startsWith("https://api.whatsapp.com/"),
        "WhatsApp link must start with https://wa.me/ or https://api.whatsapp.com/",
      ),
    phoneTitle: z.string().trim().min(2).max(80),
    phoneNumber: z.string().trim().min(5, "Phone number is required").max(60),
    phoneNote: z.string().trim().max(200).default(""),
    emailTitle: z.string().trim().min(2).max(80),
    emailAddress: z.string().trim().email("Enter a valid email address"),
    emailNote: z.string().trim().max(200).default(""),
    locationTitle: z.string().trim().min(2).max(80),
    locationText: z.string().trim().min(3, "Location / service area is required").max(200),
    socialLinks: z
      .array(
        z.object({
          label: z.string().trim().min(2, "Social label is required"),
          href: z
            .string()
            .trim()
            .refine(
              (v) => v.startsWith("http://") || v.startsWith("https://"),
              "Social link must start with https:// or http://",
            ),
        }),
      )
      .default([]),
  }),
  formSection: z.object({
    heading: z.string().trim().min(3, "Form section heading is required").max(160),
    description: z.string().trim().min(5, "Form section description is required").max(600),
    submitLabel: z.string().trim().min(2, "Submit button label is required").max(60),
  }),
  mapSection: z.object({
    heading: z.string().trim().min(3, "Map section heading is required").max(160),
    mapHref: z
      .string()
      .trim()
      .refine(
        (v) => v.startsWith("http://") || v.startsWith("https://"),
        "Map URL must start with https:// or http://",
      ),
    serviceAreaNote: z.string().trim().min(3, "Service area note is required").max(300),
  }),
});

export const pageUpdateSchema = z.object({
  headline: z.string().trim().min(3, "Main headline must be at least 3 characters").max(200),
  bodySummary: z.string().trim().min(10, "Page content must be at least 10 characters").max(5000),
  status: z.enum(["Draft", "Published"]),
  versionNote: z.string().trim().max(200).optional().default(""),
  homeContent: homePageContentSchema.optional(),
  aboutContent: aboutPageContentSchema.optional(),
  contactContent: contactPageContentSchema.optional(),
  seo: seoSchema,
});

export const pagePatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("setStatus"),
    status: z.enum(["Draft", "Published"]),
  }),
  z.object({
    action: z.literal("restoreVersion"),
    versionId: z.string().trim().min(1, "Version ID is required"),
  }),
]);

export const itineraryDaySchema = z.object({
  day: z.number().int().min(1),
  title: z.string().trim().min(2, "Day title is required").max(160),
  description: z.string().trim().min(5, "Day description must be at least 5 characters").max(2000),
});

export const packageInputSchema = z.object({
  title: z.string().trim().min(3, "Package title must be at least 3 characters").max(140),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(120)
    .regex(SLUG_REGEX, "Slug must use lowercase letters, numbers, and hyphens only (e.g. meghalaya-trip)"),
  categorySlug: z.string().trim().min(1, "Category is required"),
  destination: z.string().trim().min(2, "Destination is required").max(120),
  region: z.enum(["Northeast India", "Kerala", "Other Indian Destinations"]),
  duration: z.string().trim().min(2, "Duration is required (e.g. 6 Days / 5 Nights)").max(60),
  upcomingDeparture: z.string().trim().max(120).optional().default(""),
  startingPrice: z
    .union([z.number().nonnegative("Price cannot be negative"), z.null(), z.undefined()])
    .optional(),
  isStrangersCamp: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  status: z.enum(CMS_PACKAGE_STATUSES),
  summary: z.string().trim().min(10, "Short description must be at least 10 characters").max(400),
  overview: z.array(z.string().trim().min(1)).min(1, "Full overview description is required"),
  itinerary: z.array(itineraryDaySchema).min(1, "Add at least 1 itinerary day"),
  inclusions: z.array(z.string().trim().min(1)).default([]),
  exclusions: z.array(z.string().trim().min(1)).default([]),
  importantInfo: z.array(z.string().trim().min(1)).default([]),
  featuredImage: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/"),
      "Featured image must be a valid URL or /path",
    )
    .default(""),
  featuredImageAlt: z
    .string()
    .trim()
    .min(3, "Featured image alt text is mandatory (min 3 characters)")
    .max(200),
  galleryImages: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        url: z.string().trim().default(""),
        caption: z.string().trim().min(1, "Gallery caption is required"),
      }),
    )
    .default([]),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(3, "FAQ question is required").max(240),
        answer: z.string().trim().min(5, "FAQ answer is required").max(1000),
      }),
    )
    .default([]),
  publishDate: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Publish date must be YYYY-MM-DD")
    .optional()
    .default(""),
  seo: seoSchema,
});

export const blogInputSchema = z.object({
  title: z.string().trim().min(3, "Article title must be at least 3 characters").max(160),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(140)
    .regex(SLUG_REGEX, "Slug must use lowercase letters, numbers, and hyphens only"),
  category: z.enum(BLOG_CATEGORIES),
  author: z.string().trim().min(2, "Author name is required").max(80),
  publishedDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Publish date must be in YYYY-MM-DD format"),
  readTime: z.string().trim().min(2).max(40).default("4 min read"),
  status: z.enum(["Draft", "Published"]),
  featuredImage: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/"),
      "Featured image must be a valid URL or /path",
    )
    .default(""),
  featuredImageAlt: z
    .string()
    .trim()
    .min(3, "Featured image alt text is mandatory (min 3 characters)")
    .max(200),
  excerpt: z
    .string()
    .trim()
    .min(10, "Excerpt must be at least 10 characters")
    .max(300, "Excerpt must be 300 characters or fewer"),
  content: z.string().trim().min(20, "Article body must be at least 20 characters"),
  practicalTips: z.array(z.string().trim().min(1)).default([]),
  tags: z.array(z.string().trim().min(1)).default([]),
  relatedPackageSlugs: z.array(z.string().trim().min(1)).default([]),
  seo: seoSchema,
});

export const bannerInputSchema = z.object({
  headline: z.string().trim().min(3, "Banner headline must be at least 3 characters").max(160),
  subheadline: z.string().trim().max(300).default(""),
  ctaText: z.string().trim().max(60).default(""),
  ctaLink: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
      "CTA link must start with /, http://, or https://",
    )
    .default("/packages"),
  desktopImage: z
    .string()
    .trim()
    .min(1, "Desktop image URL is required")
    .refine(
      (val) => val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
      "Desktop image must be a valid URL or /path",
    ),
  mobileImage: z
    .string()
    .trim()
    .min(1, "Mobile image URL is required")
    .refine(
      (val) => val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
      "Mobile image must be a valid URL or /path",
    ),
  altText: z.string().trim().min(3, "Alt text is mandatory (min 3 characters)").max(200),
  active: z.boolean().default(true),
});

export const mediaAltUpdateSchema = z.object({
  altText: z.string().trim().min(3, "Alt text is mandatory (min 3 characters)").max(200),
  usedIn: z.string().trim().max(200).optional(),
});

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
