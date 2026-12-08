import { PACKAGES_PAGE_DATA, type TravelPackageItem } from "@/data/packages";

export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
}

export interface PackageGalleryItem {
  id: string;
  caption: string;
}

export interface PackageDetail extends TravelPackageItem {
  groupType: string;
  overview: string[];
  itinerary: ItineraryDay[];
  gallery: PackageGalleryItem[];
  inclusions: string[];
  exclusions: string[];
  importantInfo: string[];
  tripLeader: {
    name: string;
    role: string;
    description: string;
  };
  faqs: {
    question: string;
    answer: string;
  }[];
}

export const PACKAGE_DETAILS_PAGE_COPY = {
  notFoundTitle: "Package Not Found | Travel with Sonnet",
  sections: {
    hero: { label: "01 / Hero", primaryCta: "Enquire Now", whatsappCta: "WhatsApp Sonnet" },
    overview: { label: "02 / Overview", heading: "About This Journey" },
    tripInfo: {
      label: "03 / Trip Information",
      heading: "Key Trip Details",
      fallbackDeparture: "Flexible / Customised dates on enquiry",
    },
    itinerary: { label: "04 / Itinerary", heading: "Day-by-Day Travel Plan" },
    gallery: { label: "05 / Gallery", heading: "Destination & Experience Photographs" },
    inclusions: { label: "06 / Inclusions", heading: "What's Included" },
    exclusions: { label: "07 / Exclusions", heading: "What's Not Included" },
    importantInfo: { label: "08 / Important Information", heading: "Group Requirements & Travel Notes" },
    tripLeader: { label: "09 / Trip Leader", linkLabel: "Learn more about Sonnet", linkHref: "/about" },
    faqs: { label: "10 / FAQs", heading: "Package Questions" },
    enquiry: {
      label: "11 / Enquiry",
      description:
        "Reach out directly via WhatsApp, phone, or the enquiry form below to discuss dates, group size, and a personalised quotation.",
      whatsappCta: "Chat on WhatsApp",
      submitLabel: "Send Package Enquiry",
    },
  },
  defaultInclusions: [
    "Curated accommodation on sharing/customised basis as agreed",
    "Local ground transport as per the confirmed itinerary",
    "Meals as specified in the final trip quotation",
    "Local guides and planned group activities",
    "Personal trip planning, coordination, and leadership by Sonnet",
  ],
  defaultExclusions: [
    "Flights or train tickets to and from the trip starting point (unless requested)",
    "Personal expenses, shopping, and optional paid activities not listed",
    "Meals not explicitly mentioned in the confirmed itinerary",
    "Travel insurance and expenses arising from weather or unforeseen delays",
  ],
  defaultImportantInfo: [
    "Exact departure dates and final quotation are confirmed upon enquiry.",
    "Itinerary order may be adjusted slightly based on local weather and road conditions.",
    "Valid government photo ID is required for all travellers during check-in and permits.",
    "Group size and pacing are tailored to ensure comfort for everyone travelling.",
  ],
  defaultTripLeader: {
    name: "Sonnet",
    role: "Founder & Personal Trip Leader",
    description:
      "Sonnet personally plans the itinerary, vets local stays and transport partners, coordinates pre-trip preparation, and leads the journey so every traveller feels supported from start to finish.",
  },
};

const CUSTOM_ITINERARIES: Record<string, ItineraryDay[]> = {
  "meghalaya-group-journey": [
    { day: 1, title: "Arrival in Guwahati & Transfer to Shillong", description: "Group meetup, briefing with Sonnet, Umiam Lake stop, and check-in at Shillong." },
    { day: 2, title: "Shillong to Cherrapunji (Sohra)", description: "Scenic drive past waterfalls, viewpoints, and limestone caves with local guide support." },
    { day: 3, title: "Double Decker Living Root Bridge Trek", description: "Guided village trail to Nongriat and relaxed evening with the group." },
    { day: 4, title: "Mawlynnong & Dawki", description: "Visit Asia's cleanest village and Umngot River with local lunch stop." },
    { day: 5, title: "Krang Suri Waterfall & Return to Shillong", description: "Morning visit to Krang Suri, free time at Police Bazar, and farewell group dinner." },
    { day: 6, title: "Departure from Guwahati", description: "Breakfast, group wrap-up, and drop-off at Guwahati airport/railway station." },
  ],
  "munnar-wayanad-womens-retreat": [
    { day: 1, title: "Arrival & Munnar Tea Estates", description: "Welcome meetup with Sonnet, transfer to Munnar, and sunset walk through tea gardens." },
    { day: 2, title: "Munnar Hills & Local Experiences", description: "Eravikulam viewpoints, spice plantation visit, and relaxed group conversations." },
    { day: 3, title: "Transfer to Wayanad & Forest Stay", description: "Scenic drive to Wayanad, check-in at curated stay, and evening gathering." },
    { day: 4, title: "Wayanad Morning Trail & Departure", description: "Easy morning sightseeing, local lunch, and onward departure." },
  ],
  "himachal-strangers-camp": [
    { day: 1, title: "Arrival & Group Icebreaker", description: "Meet fellow travellers and Sonnet, check-in, and welcome evening session." },
    { day: 2, title: "Mountain Village Exploration", description: "Guided village walk, local café stops, and panoramic valley views." },
    { day: 3, title: "Scenic Trail & Campfire Night", description: "Moderate mountain hike followed by shared dinner and campfire stories." },
    { day: 4, title: "Valley Transfer & River Stop", description: "Scenic road journey to the next valley with riverside relaxation." },
    { day: 5, title: "Local Culture & Craft Experience", description: "Explore heritage temples, local markets, and regional cuisine." },
    { day: 6, title: "Free Exploration & Farewell Gathering", description: "Slow morning, optional local activities, and final group celebration." },
    { day: 7, title: "Departure", description: "Breakfast, group photos, and onward return journey." },
  ],
};

function buildDefaultItinerary(pkg: TravelPackageItem): ItineraryDay[] {
  const daysMatch = pkg.duration.match(/(\d+)\s*Days?/i);
  const totalDays = daysMatch ? Math.max(2, Math.min(Number(daysMatch[1]), 7)) : 4;

  return Array.from({ length: totalDays }, (_, idx) => {
    const day = idx + 1;
    if (day === 1) {
      return {
        day,
        title: `Arrival in ${pkg.destination} & Group Orientation`,
        description: `Meet Sonnet and the group, transfer to your stay in ${pkg.destination}, and settle in for the journey.`,
      };
    }
    if (day === totalDays) {
      return {
        day,
        title: `Final Morning & Departure from ${pkg.destination}`,
        description: `Breakfast, final group wrap-up, and coordinated transfer for your onward departure.`,
      };
    }
    return {
      day,
      title: `Day ${day} — Curated ${pkg.destination} Exploration`,
      description: `Thoughtfully paced sightseeing, local experiences, and shared meals coordinated through Sonnet's local partner network.`,
    };
  });
}

export function getPackageDetailBySlug(slug: string): PackageDetail | null {
  const pkg = PACKAGES_PAGE_DATA.packages.find((item) => item.slug === slug);
  if (!pkg) return null;

  const itinerary = CUSTOM_ITINERARIES[pkg.slug] ?? buildDefaultItinerary(pkg);

  return {
    ...pkg,
    groupType: pkg.isStrangersCamp
      ? `${pkg.category} (Open to Solo Travellers & Strangers Camp)`
      : pkg.category,
    overview: [
      pkg.summary,
      `This journey to ${pkg.destination} is personally planned and coordinated by Sonnet with trusted local accommodation, transport, and guide partners so you can focus on the experience.`,
    ],
    itinerary,
    gallery: [
      { id: "g1", caption: `${pkg.destination} — Landscape highlight` },
      { id: "g2", caption: `${pkg.destination} — Group travel moment` },
      { id: "g3", caption: `${pkg.destination} — Stay & local hospitality` },
      { id: "g4", caption: `${pkg.destination} — Cultural & food experience` },
    ],
    inclusions: PACKAGE_DETAILS_PAGE_COPY.defaultInclusions,
    exclusions: PACKAGE_DETAILS_PAGE_COPY.defaultExclusions,
    importantInfo: PACKAGE_DETAILS_PAGE_COPY.defaultImportantInfo,
    tripLeader: PACKAGE_DETAILS_PAGE_COPY.defaultTripLeader,
    faqs: [
      {
        question: `What is the price for ${pkg.title}?`,
        answer:
          "Pricing depends on travel season, group size, and stay preferences. Submit an enquiry below or message on WhatsApp to receive a clear, personalised quotation.",
      },
      {
        question: "Can this itinerary be customised for my group?",
        answer:
          "Yes. Private family, college, corporate, and friend groups can customise dates, pacing, and inclusions directly with Sonnet.",
      },
      {
        question: "How do I confirm my spot?",
        answer:
          "Use the enquiry form below, call, or send a WhatsApp message. Sonnet will discuss your requirements and share the next steps for confirmation.",
      },
    ],
  };
}
