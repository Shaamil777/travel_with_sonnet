export interface NavLink {
  label: string;
  href: string;
}

export interface TestimonialItem {
  id: string;
  customerName: string;
  tripReference: string;
  review: string;
}

export const SITE_DATA = {
  brandName: "Travel with Sonnet",
  domain: "travelsonnet.com",
  tagline: "Journeys that stay with you.",
  centralIdea: "Travel with someone who personally cares about your journey.",
  whatsappHref: "https://wa.me/910000000000",
  phoneHref: "tel:+910000000000",
  phonePlaceholder: "+91 XXXXX XXXXX (To be confirmed)",
  emailHref: "mailto:hello@travelsonnet.com",
  emailPlaceholder: "hello@travelsonnet.com",
  locationPlaceholder: "Service area / business location (To be confirmed)",
  mapHref: "https://maps.google.com/?q=India",
  socialLinks: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "Facebook", href: "https://facebook.com" },
    { label: "YouTube", href: "https://youtube.com" },
  ] as NavLink[],
  socialLinksText: "Instagram | Facebook | YouTube (Links TBD)",
  metadata: {
    defaultTitle: "Travel with Sonnet — Journeys that stay with you",
    defaultDescription:
      "Founder-led group journeys, strangers camps, and customised holidays across India personally planned and led by Sonnet.",
  },
  navbar: {
    links: [
      { label: "Packages", href: "/packages" },
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
    ] as NavLink[],
    cta: { label: "Enquire Now", href: "/contact" },
  },
  footer: {
    sectionLabel: "14 / Footer",
    navigationHeading: "Navigation",
    experiencesHeading: "Travel Experiences",
    contactHeading: "Contact & Social",
    socialHeading: "Social Links",
    whatsappLabel: "WhatsApp Direct Chat",
    homeLabel: "Home",
  },
  finalCta: {
    sectionLabel: "13 / Final CTA",
    heading: "Ready to plan your next journey?",
    description:
      "Whether you want to join an upcoming group departure, experience a strangers camp, or plan a customised holiday for your family or team, start a conversation directly with Sonnet.",
    primaryCta: { label: "Plan Your Trip", href: "/contact" },
    secondaryCta: { label: "Explore Packages", href: "/packages" },
    whatsappCta: { label: "Enquire on WhatsApp", href: "https://wa.me/910000000000" },
  },
  testimonials: [
    {
      id: "t1",
      customerName: "Traveller Name (Placeholder)",
      tripReference: "Meghalaya Group Journey",
      review:
        "Placeholder for verified customer review — describing personal care, smooth coordination, and memorable group experiences led by Sonnet.",
    },
    {
      id: "t2",
      customerName: "Traveller Name (Placeholder)",
      tripReference: "Women's Only Trip",
      review:
        "Placeholder for verified customer review — highlighting safety, comfort, and the warmth of travelling with a welcoming group.",
    },
    {
      id: "t3",
      customerName: "Traveller Name (Placeholder)",
      tripReference: "Family Customised Holiday",
      review:
        "Placeholder for verified customer review — noting the relaxed pace, reliable stays, and direct support throughout the journey.",
    },
  ] as TestimonialItem[],
};
