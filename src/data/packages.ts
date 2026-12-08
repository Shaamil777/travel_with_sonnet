export type PackageStatus = "Published" | "Upcoming" | "Fully booked";

export interface TravelPackageItem {
  slug: string;
  title: string;
  destination: string;
  region: "Northeast India" | "Kerala" | "Other Indian Destinations";
  duration: string;
  category: string;
  categorySlug: string;
  isStrangersCamp?: boolean;
  isFeatured?: boolean;
  upcomingDeparture?: string;
  priceLabel: string;
  status: PackageStatus;
  summary: string;
}

export interface PackageFaqItem {
  question: string;
  answer: string;
}

export const PACKAGES_PAGE_DATA = {
  metadata: {
    title: "Travel Packages & Group Journeys | Travel with Sonnet",
    description:
      "Browse group tours, women-only trips, strangers camps, family customised holidays, school & college tours, corporate tours, and senior camps across India.",
  },
  intro: {
    sectionLabel: "01 / Page Introduction",
    heading: "Explore Travel Packages & Curated Journeys",
    description:
      "Discover thoughtfully organised group journeys, strangers camps, and customised holidays across India. Every trip is personally planned, coordinated, and led by Sonnet with trusted local partners.",
    primaryCta: { label: "Browse All Packages", href: "#all-packages" },
    secondaryCta: { label: "Plan Your Trip", href: "/contact" },
  },
  featured: {
    sectionLabel: "02 / Featured & Upcoming Journeys",
    heading: "Upcoming Departures & Featured Trips",
    cardCtaLabel: "View Details",
  },
  categories: {
    sectionLabel: "03 / Package Categories",
    heading: "Browse by Trip Category",
    description:
      "Six core trip categories from the Travel with Sonnet brochure, including Strangers Camps represented within our Group Customised Trips.",
    filterButtonLabel: "Filter Category",
    strangersNoteHeading: "Strangers Camps (Group Travel Experience)",
    strangersNoteBody:
      "Travelling solo or looking to meet new companions? Filter by Group Customised Trips or toggle Strangers Camps Only in the package list below.",
  },
  destinations: {
    sectionLabel: "04 / Destination Discovery",
    heading: "Explore Destinations Across India",
    description:
      "Destinations are updated dynamically as new departures and customised routes are added.",
  },
  grid: {
    sectionLabel: "05 / Package Cards",
    heading: "All Travel Packages",
    searchPlaceholder: "Search destination or trip name...",
    regions: ["All Regions", "Northeast India", "Kerala", "Other Indian Destinations"] as const,
    strangersToggleLabel: "Strangers Camps Only",
    resetButtonLabel: "Reset Filters",
    emptyStateTitle: "No packages match your current filters.",
    emptyStateButton: "Show All Packages",
    viewDetailsLabel: "View Details",
    enquireNowLabel: "Enquire Now",
  },
  customisedEnquiry: {
    sectionLabel: "06 / Customised Trip Enquiry",
    heading: "Looking for a customised itinerary for your group or family?",
    description:
      "Destinations, travel dates, and group sizes vary. Tell Sonnet where you want to go, who is travelling, and your preferred dates to receive a personalised plan and quotation.",
    highlights: [
      "Tailored itineraries for families, friends, schools, colleges, and corporate teams",
      "Flexible travel dates, stay preferences, and pacing",
      "Direct planning conversation with Sonnet via WhatsApp, phone, or enquiry form",
    ],
    primaryCta: { label: "Plan Your Trip", href: "/contact" },
    whatsappLabel: "Chat on WhatsApp",
  },
  faqs: {
    sectionLabel: "07 / FAQs",
    heading: "Frequently Asked Questions",
    items: [
      {
        question: "Why do most packages show 'Enquire for pricing'?",
        answer:
          "Travel costs vary based on season, group size, accommodation preferences, and departure dates. Enquiring lets Sonnet share an accurate, transparent quotation tailored to your trip.",
      },
      {
        question: "Can I join a group trip or strangers camp as a solo traveller?",
        answer:
          "Yes. Our Group Customised Trips and Strangers Camps are specifically designed to welcome solo travellers as well as small groups of friends.",
      },
      {
        question: "Does Sonnet personally lead the trips?",
        answer:
          "Yes. Sonnet personally plans, coordinates, and accompanies group journeys, supported by trusted local guides and travel partners.",
      },
      {
        question: "Can an existing package itinerary be customised?",
        answer:
          "Yes. For Family Customised Trips, Corporate Tours, School & College Tours, and private groups, itineraries can be adapted to your dates and requirements.",
      },
      {
        question: "How do I book or enquire about a package?",
        answer:
          "Open any package to review its details and click Enquire Now, or reach out directly via the Contact page, phone, or WhatsApp.",
      },
    ] as PackageFaqItem[],
  },
  finalCtaSectionLabel: "08 / Final Enquiry CTA",
  packages: [
    {
      slug: "meghalaya-group-journey",
      title: "Meghalaya Hills & Living Root Bridges",
      destination: "Meghalaya",
      region: "Northeast India",
      duration: "6 Days / 5 Nights",
      category: "Group Customised Trips",
      categorySlug: "group-trips",
      isStrangersCamp: true,
      isFeatured: true,
      upcomingDeparture: "Upcoming batch — Dates on enquiry",
      priceLabel: "Enquire for pricing",
      status: "Upcoming",
      summary:
        "Explore Shillong, Cherrapunji, Dawki, and Mawlynnong in a small, personally led group journey.",
    },
    {
      slug: "munnar-wayanad-womens-retreat",
      title: "Munnar & Wayanad Women's Only Escape",
      destination: "Munnar & Wayanad",
      region: "Kerala",
      duration: "4 Days / 3 Nights",
      category: "Women's Only Trips",
      categorySlug: "women-only-trips",
      isFeatured: true,
      upcomingDeparture: "Upcoming batch — Dates on enquiry",
      priceLabel: "Enquire for pricing",
      status: "Upcoming",
      summary:
        "A safe, welcoming women-only group journey through tea gardens, misty hills, and local Kerala culture.",
    },
    {
      slug: "himachal-strangers-camp",
      title: "Himachal Mountain Strangers Camp",
      destination: "Himachal Pradesh",
      region: "Other Indian Destinations",
      duration: "7 Days / 6 Nights",
      category: "Group Customised Trips",
      categorySlug: "group-trips",
      isStrangersCamp: true,
      isFeatured: true,
      upcomingDeparture: "Next batch opening soon",
      priceLabel: "Enquire for pricing",
      status: "Upcoming",
      summary:
        "Join solo travellers and new companions for shared mountain stays, scenic trails, and campfire evenings.",
    },
    {
      slug: "kashmir-family-custom-holiday",
      title: "Kashmir Valley Customised Family Holiday",
      destination: "Kashmir",
      region: "Other Indian Destinations",
      duration: "6 Days / 5 Nights",
      category: "Family Customised Trips",
      categorySlug: "family-trips",
      isFeatured: true,
      priceLabel: "Enquire for pricing",
      status: "Published",
      summary:
        "A relaxed, tailor-made itinerary through Srinagar, Gulmarg, and Pahalgam designed around your family's pace.",
    },
    {
      slug: "assam-arunachal-educational-tour",
      title: "Assam & Arunachal Heritage & Nature Tour",
      destination: "Assam & Arunachal Pradesh",
      region: "Northeast India",
      duration: "7 Days / 6 Nights",
      category: "School & College Tours",
      categorySlug: "school-college-tours",
      priceLabel: "Enquire for pricing",
      status: "Published",
      summary:
        "Structured educational and cultural exploration designed for school and college student groups with full supervision.",
    },
    {
      slug: "wayanad-corporate-team-retreat",
      title: "Wayanad Corporate Offsite & Nature Retreat",
      destination: "Wayanad",
      region: "Kerala",
      duration: "3 Days / 2 Nights",
      category: "Corporate Tours",
      categorySlug: "corporate-tours",
      priceLabel: "Enquire for pricing",
      status: "Published",
      summary:
        "Well-coordinated team retreat combining comfortable stays, outdoor activities, and smooth group logistics.",
    },
    {
      slug: "rajasthan-senior-citizens-camp",
      title: "Rajasthan Heritage & Comfort Senior Camp",
      destination: "Rajasthan",
      region: "Other Indian Destinations",
      duration: "5 Days / 4 Nights",
      category: "Old Age Camp",
      categorySlug: "old-age-camps",
      upcomingDeparture: "Seasonal departure — Dates on enquiry",
      priceLabel: "Enquire for pricing",
      status: "Published",
      summary:
        "Thoughtfully paced cultural journey tailored for older adults with comfortable transport, accessible stays, and attentive care.",
    },
    {
      slug: "kerala-customised-family-getaway",
      title: "Kerala Backwaters & Hills Customised Holiday",
      destination: "Kerala",
      region: "Kerala",
      duration: "5 Days / 4 Nights",
      category: "Family Customised Trips",
      categorySlug: "family-trips",
      priceLabel: "Enquire for pricing",
      status: "Published",
      summary:
        "Flexible family itinerary covering Munnar, Alleppey, and Kochi with trusted local stays and transport.",
    },
  ] as TravelPackageItem[],
};
