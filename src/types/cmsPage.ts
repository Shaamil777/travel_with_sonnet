export interface HomePageContent {
  hero: {
    eyebrow: string;
    headline: string;
    supportingCopy: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  introduction: {
    heading: string;
    paragraphs: string[];
    pillars: { title: string; description: string }[];
  };
  strangersCamps: {
    heading: string;
    description: string;
    highlightsHeading: string;
    highlights: string[];
    stepsHeading: string;
    steps: { step: string; title: string; detail: string }[];
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  meetSonnet: {
    heading: string;
    leadQuote: string;
    story: string[];
    keyPoints: string[];
    portraitImage: string;
    portraitAlt: string;
    ctaLabel: string;
    ctaHref: string;
  };
  whyTravelWithUs: {
    heading: string;
    reasons: { title: string; description: string }[];
  };
  destinations: {
    heading: string;
    ctaLabel: string;
    ctaHref: string;
    groups: {
      region: string;
      description: string;
      places: { name: string; highlight: string }[];
    }[];
  };
  testimonials: {
    heading: string;
    items: { id: string; customerName: string; tripReference: string; review: string }[];
  };
  travelMoments: {
    heading: string;
    description: string;
    items: { id: string; type: "Photo" | "Video"; title: string; location: string }[];
  };
  finalCta: {
    heading: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    whatsappCtaLabel: string;
    whatsappCtaHref: string;
  };
}

export interface AboutPageContent {
  brandIntro: {
    heading: string;
    centralIdea: string;
    description: string;
  };
  story: {
    heading: string;
    paragraphs: string[];
  };
  founder: {
    heading: string;
    paragraphs: string[];
    portraitImage: string;
    portraitAlt: string;
  };
  approach: {
    heading: string;
    steps: { title: string; detail: string }[];
  };
  operations: {
    heading: string;
    points: string[];
  };
  philosophy: {
    heading: string;
    pillars: { title: string; detail: string }[];
  };
  milestone: {
    heading: string;
    metricTitle: string;
    metricNote: string;
    highlights: string[];
  };
  testimonialsHeading: string;
}

export interface ContactPageContent {
  intro: {
    heading: string;
    description: string;
  };
  channels: {
    heading: string;
    whatsappTitle: string;
    whatsappDescription: string;
    whatsappCtaLabel: string;
    whatsappHref: string;
    phoneTitle: string;
    phoneNumber: string;
    phoneNote: string;
    emailTitle: string;
    emailAddress: string;
    emailNote: string;
    locationTitle: string;
    locationText: string;
    socialLinks: { label: string; href: string }[];
  };
  formSection: {
    heading: string;
    description: string;
    submitLabel: string;
  };
  mapSection: {
    heading: string;
    mapHref: string;
    serviceAreaNote: string;
  };
}

export interface PageVersionSnapshot {
  id: string;
  versionNumber: number;
  savedAt: string;
  savedBy: string;
  status: "Draft" | "Published";
  note: string;
  headline: string;
  bodySummary: string;
  homeContent?: HomePageContent;
  aboutContent?: AboutPageContent;
  contactContent?: ContactPageContent;
  seo: {
    metaTitle: string;
    metaDescription: string;
    metaKeywords: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
}
