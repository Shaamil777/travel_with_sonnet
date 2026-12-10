export interface CmsNavItem {
  label: string;
  href: string;
  sectionCode: string;
}

export interface CmsPageItem {
  slug: "home" | "about" | "contact";
  title: string;
  liveHref: string;
  status: "Published" | "Draft";
  lastUpdated: string;
  editableScope: string;
  headline: string;
  bodySummary: string;
  metaTitle: string;
  metaDescription: string;
}

export interface CmsBannerItem {
  id: string;
  headline: string;
  subheadline: string;
  ctaText: string;
  ctaLink: string;
  desktopImage: string;
  mobileImage: string;
  altText: string;
  active: boolean;
}

export interface CmsMediaItem {
  id: string;
  filename: string;
  url: string;
  altText: string;
  dimensions: string;
  size: string;
  uploadedAt: string;
  usedIn: string;
}

export interface CmsActivityItem {
  id: string;
  action: string;
  target: string;
  actor: string;
  timestamp: string;
}

export const CMS_NAV_ITEMS: CmsNavItem[] = [
  { label: "Dashboard", href: "/cms", sectionCode: "01" },
  { label: "Pages", href: "/cms/pages", sectionCode: "02" },
  { label: "Travel Packages", href: "/cms/packages", sectionCode: "03" },
  { label: "Blog Posts", href: "/cms/blog", sectionCode: "04" },
  { label: "Hero Banners", href: "/cms/banners", sectionCode: "05" },
  { label: "Media Library", href: "/cms/media", sectionCode: "06" },
];

export const CMS_PAGES: CmsPageItem[] = [
  {
    slug: "home",
    title: "Homepage",
    liveHref: "/",
    status: "Published",
    lastUpdated: "2026-12-07",
    editableScope: "Hero copy, intro pillars, Strangers Camps text, Meet Sonnet bio, destinations, and SEO metadata.",
    headline: "Not just a trip. A journey worth remembering.",
    bodySummary:
      "Discover thoughtfully planned journeys across India, meet new people, explore unfamiliar places, and create memories along the way. Every journey personally planned and led by Sonnet.",
    metaTitle: "Travel with Sonnet — Journeys that stay with you",
    metaDescription:
      "Discover thoughtfully planned group journeys, strangers camps, and customised holidays across India, personally planned and led by Sonnet.",
  },
  {
    slug: "about",
    title: "About Us",
    liveHref: "/about",
    status: "Published",
    lastUpdated: "2026-12-07",
    editableScope: "Brand intro, founder story, planning approach, operations, travel philosophy, milestone metric, and SEO.",
    headline: "Travel with Sonnet — Journeys that stay with you.",
    bodySummary:
      "Travel with Sonnet is a founder-led travel experience company offering thoughtfully organised group journeys, strangers camps, and customised holidays across India.",
    metaTitle: "About Travel with Sonnet | Founder-Led Group Journeys",
    metaDescription:
      "Meet Sonnet and learn how Travel with Sonnet personally plans, coordinates, and leads group journeys, strangers camps, and customised holidays across India.",
  },
  {
    slug: "contact",
    title: "Contact",
    liveHref: "/contact",
    status: "Published",
    lastUpdated: "2026-12-07",
    editableScope: "Intro text, phone, WhatsApp number, email, office/service area, map link, and SEO. (Enquiry form is system-managed.)",
    headline: "Start a Conversation About Your Next Journey",
    bodySummary:
      "Reach out directly to Sonnet via WhatsApp, phone, email, or the travel enquiry form to join a group trip or plan a customised holiday.",
    metaTitle: "Contact & Travel Enquiries | Travel with Sonnet",
    metaDescription:
      "Start a conversation with Sonnet via WhatsApp, phone, email, or the travel enquiry form to join a group trip or plan a customised holiday.",
  },
];

export const CMS_INITIAL_BANNERS: CmsBannerItem[] = [
  {
    id: "banner-1",
    headline: "Not just a trip. A journey worth remembering.",
    subheadline:
      "Discover thoughtfully planned journeys across India, personally planned and led by Sonnet.",
    ctaText: "Explore Journeys",
    ctaLink: "/packages",
    desktopImage: "/images/hero-desktop-1.jpg",
    mobileImage: "/images/hero-mobile-1.jpg",
    altText: "Group of travellers on a misty hill trail in Meghalaya",
    active: true,
  },
  {
    id: "banner-2",
    headline: "Arrive as strangers. Return as travel companions.",
    subheadline:
      "Join upcoming Strangers Camps and Women's Only journeys across Northeast India, Kerala, and Himachal.",
    ctaText: "View Strangers Camps",
    ctaLink: "/packages?strangers=true",
    desktopImage: "/images/hero-desktop-2.jpg",
    mobileImage: "/images/hero-mobile-2.jpg",
    altText: "Travellers gathered around a mountain campfire during a strangers camp",
    active: true,
  },
];

export const CMS_INITIAL_MEDIA: CmsMediaItem[] = [
  {
    id: "media-1",
    filename: "meghalaya-living-root-bridge.jpg",
    url: "/images/meghalaya-living-root-bridge.jpg",
    altText: "Double decker living root bridge in Nongriat, Meghalaya",
    dimensions: "1920 × 1080",
    size: "420 KB",
    uploadedAt: "2026-12-05",
    usedIn: "Package: Meghalaya Hills & Living Root Bridges",
  },
  {
    id: "media-2",
    filename: "munnar-tea-estates-womens-trip.jpg",
    url: "/images/munnar-tea-estates-womens-trip.jpg",
    altText: "Misty tea gardens in Munnar, Kerala during a women's only group trip",
    dimensions: "1600 × 1066",
    size: "365 KB",
    uploadedAt: "2026-12-05",
    usedIn: "Package: Munnar & Wayanad Women's Only Escape",
  },
  {
    id: "media-3",
    filename: "sonnet-founder-portrait.jpg",
    url: "/images/sonnet-founder-portrait.jpg",
    altText: "Sonnet leading a group journey in the hills",
    dimensions: "1200 × 1200",
    size: "290 KB",
    uploadedAt: "2026-12-06",
    usedIn: "Home & About Page",
  },
  {
    id: "media-4",
    filename: "himachal-strangers-camp.jpg",
    url: "/images/himachal-strangers-camp.jpg",
    altText: "Mountain camp stay and trail view in Himachal Pradesh",
    dimensions: "1920 × 1080",
    size: "510 KB",
    uploadedAt: "2026-12-07",
    usedIn: "Package: Himachal Mountain Strangers Camp",
  },
];

export const CMS_RECENT_ACTIVITY: CmsActivityItem[] = [
  {
    id: "act-1",
    action: "Updated Package",
    target: "Meghalaya Hills & Living Root Bridges",
    actor: "Admin (Sonnet)",
    timestamp: "Today, 10:30 AM",
  },
  {
    id: "act-2",
    action: "Published Blog Post",
    target: "Best Time to Visit Meghalaya",
    actor: "Admin (Sonnet)",
    timestamp: "Yesterday, 4:15 PM",
  },
  {
    id: "act-3",
    action: "Updated Page SEO",
    target: "Homepage (/)",
    actor: "Admin (Sonnet)",
    timestamp: "2 days ago",
  },
  {
    id: "act-4",
    action: "Uploaded Media",
    target: "himachal-strangers-camp.jpg",
    actor: "Admin (Sonnet)",
    timestamp: "3 days ago",
  },
];

export const CMS_PACKAGE_STATUSES = [
  "Draft",
  "Published",
  "Upcoming",
  "Fully booked",
  "Completed",
  "Archived",
] as const;
