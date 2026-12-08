export interface BrandPillar {
  title: string;
  description: string;
}

export interface FeaturedJourney {
  slug: string;
  title: string;
  destination: string;
  duration: string;
  category: string;
  upcomingDeparture?: string;
  priceLabel: string;
  status: "Published" | "Upcoming" | "Fully booked";
  summary: string;
}

export interface TravelExperienceCategory {
  title: string;
  slug: string;
  audience: string;
  description: string;
}

export interface DestinationGroup {
  region: string;
  description: string;
  places: {
    name: string;
    highlight: string;
  }[];
}

export interface TravelMomentItem {
  id: string;
  type: "Photo" | "Video";
  title: string;
  location: string;
}

export interface BlogHighlightItem {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  readTime: string;
}

export const HOME_PAGE_DATA = {
  metadata: {
    title: "Travel with Sonnet — Journeys that stay with you",
    description:
      "Discover thoughtfully planned group journeys, strangers camps, and customised holidays across India, personally planned and led by Sonnet.",
  },
  hero: {
    sectionLabel: "02 / Hero",
    eyebrow: "Travel with Sonnet — Journeys that stay with you.",
    headline: "Not just a trip. A journey worth remembering.",
    supportingCopy:
      "Discover thoughtfully planned journeys across India, meet new people, explore unfamiliar places, and create memories along the way. Every journey personally planned and led by Sonnet.",
    primaryCta: { label: "Explore Journeys", href: "/packages" },
    secondaryCta: { label: "Plan Your Trip", href: "/contact" },
    mediaPlaceholder: "Hero Photograph Placeholder — Immersive real travel moment across India",
  },
  introduction: {
    sectionLabel: "03 / Introduction",
    heading: "Travel with someone who personally cares about your journey.",
    paragraphs: [
      "Travel with Sonnet is a founder-led travel experience company offering thoughtfully organised group journeys, customised holidays, and opportunities for strangers to travel together and become companions.",
      "Sonnet is not simply selling travel packages. She personally plans, coordinates, and leads the journeys, supported by trusted local connections and travel partners across India.",
    ],
    pillars: [
      {
        title: "Personally led journeys",
        description: "Sonnet personally plans, manages, and accompanies the trips.",
      },
      {
        title: "Travel with new people",
        description: "Shared experiences through strangers camps and group journeys.",
      },
      {
        title: "Thoughtfully organised",
        description:
          "Accommodation, transport, local guides, and activities coordinated through Sonnet's network.",
      },
      {
        title: "Travel for different people",
        description:
          "Experiences for students, women, families, older adults, and working professionals.",
      },
    ] as BrandPillar[],
  },
  featuredJourneys: {
    sectionLabel: "04 / Featured Journeys",
    heading: "Selected Upcoming & Popular Packages",
    cta: { label: "Explore Packages", href: "/packages" },
    cardCtaLabel: "View Details",
    items: [
      {
        slug: "meghalaya-group-journey",
        title: "Meghalaya Hills & Living Root Bridges",
        destination: "Meghalaya, Northeast India",
        duration: "6 Days / 5 Nights",
        category: "Group Customised Trips",
        upcomingDeparture: "Upcoming batch — Dates on enquiry",
        priceLabel: "Enquire for pricing",
        status: "Upcoming",
        summary:
          "Explore Shillong, Cherrapunji, Dawki, and Mawlynnong with a small, personally led group.",
      },
      {
        slug: "munnar-wayanad-womens-retreat",
        title: "Munnar & Wayanad Women's Only Escape",
        destination: "Kerala",
        duration: "4 Days / 3 Nights",
        category: "Women's Only Trips",
        upcomingDeparture: "Upcoming batch — Dates on enquiry",
        priceLabel: "Enquire for pricing",
        status: "Upcoming",
        summary:
          "A safe, welcoming women-only group journey through tea gardens, misty hills, and local culture.",
      },
      {
        slug: "himachal-strangers-camp",
        title: "Himachal Mountain Strangers Camp",
        destination: "Himachal Pradesh",
        duration: "7 Days / 6 Nights",
        category: "Group Customised Trips",
        upcomingDeparture: "Next batch opening soon",
        priceLabel: "Enquire for pricing",
        status: "Published",
        summary:
          "Join solo travellers and new companions for shared mountain stays, scenic trails, and campfire evenings.",
      },
      {
        slug: "kashmir-family-custom-holiday",
        title: "Kashmir Valley Customised Family Holiday",
        destination: "Kashmir",
        duration: "6 Days / 5 Nights",
        category: "Family Customised Trips",
        priceLabel: "Enquire for pricing",
        status: "Published",
        summary:
          "A relaxed, tailor-made itinerary through Srinagar, Gulmarg, and Pahalgam designed around your family's pace.",
      },
    ] as FeaturedJourney[],
  },
  travelExperiences: {
    sectionLabel: "05 / Travel Experiences",
    heading: "Different Types of Trips & Audiences",
    description:
      "Thoughtfully planned group and customised travel experiences designed for students, working professionals, women, families, friends, and older adults.",
    items: [
      {
        title: "School & College Tours",
        slug: "school-college-tours",
        audience: "Students & Educational Institutions",
        description:
          "Safe, well-coordinated educational and recreational tours planned with structured itineraries and supervision.",
      },
      {
        title: "Corporate Tours",
        slug: "corporate-tours",
        audience: "Working Professionals & Teams",
        description:
          "Team offsites and group retreats that balance relaxation, local exploration, and seamless logistics.",
      },
      {
        title: "Women's Only Trips",
        slug: "women-only-trips",
        audience: "Women Travellers",
        description:
          "Supportive, personally led women-only journeys built around comfort, safety, and genuine connection.",
      },
      {
        title: "Family Customised Trips",
        slug: "family-trips",
        audience: "Families & Multi-Generational Groups",
        description:
          "Customised holidays tailored to your family's dates, comfort preferences, and travel rhythm.",
      },
      {
        title: "Group Customised Trips",
        slug: "group-trips",
        audience: "Friends, Communities & Strangers Camps",
        description:
          "Curated group departures and strangers camps where shared travel turns into lasting friendships.",
      },
      {
        title: "Old Age Camp",
        slug: "old-age-camps",
        audience: "Older Adults & Senior Travellers",
        description:
          "Thoughtfully paced, comfortable journeys with attentive care, accessible stays, and warm companionship.",
      },
    ] as TravelExperienceCategory[],
  },
  strangersCamps: {
    sectionLabel: "06 / Strangers Camps",
    heading: "Arrive as strangers. Return as travel companions.",
    description:
      "Many people want to travel but don't always have a group ready to go. Our Strangers Camps bring together like-minded solo travellers and small groups on personally led journeys across India.",
    highlightsHeading: "What makes Strangers Camps special",
    highlights: [
      "Open to solo travellers, friends, and working professionals",
      "Personally hosted and coordinated by Sonnet from start to finish",
      "Shared stays, local food experiences, and group conversations",
      "Safe, respectful, and welcoming group environment",
    ],
    stepsHeading: "How it works",
    steps: [
      { step: "1", title: "Pick an upcoming camp", detail: "Browse open group departures or enquire for upcoming dates." },
      { step: "2", title: "Speak with Sonnet", detail: "Understand the itinerary, group vibe, and travel details directly." },
      { step: "3", title: "Join the journey", detail: "Meet fellow travellers, explore together, and make memories." },
    ],
    primaryCta: { label: "Explore Group Trips", href: "/packages?category=group-trips" },
    secondaryCta: { label: "Enquire Now", href: "/contact" },
  },
  meetSonnet: {
    sectionLabel: "07 / Meet Sonnet",
    heading: "Meet Sonnet — The Founder & Trip Leader",
    portraitPlaceholder: "Founder Portrait Placeholder: Sonnet leading a group journey",
    leadQuote: "Travel with someone who personally cares about your journey.",
    story: [
      "Travel with Sonnet was built on a simple belief: a great journey is shaped by the people who plan it and the care put into every detail.",
      "Unlike large travel corporations that hand you off to anonymous call centres, Sonnet personally designs each itinerary, coordinates stays and local guides through trusted networks, and accompanies groups on the road.",
    ],
    keyPoints: [
      "Personally plans and coordinates every itinerary",
      "Accompanies group journeys as trip leader",
      "Backed by trusted local connections and travel partners across India",
      "Confirmed trip/group milestone metric to be added once finalised",
    ],
    cta: { label: "Read Sonnet's Story", href: "/about" },
  },
  whyTravelWithUs: {
    sectionLabel: "08 / Why Travel With Us",
    heading: "Personal coordination, trusted local connections.",
    reasons: [
      {
        title: "Direct Founder Involvement",
        description:
          "From your first enquiry to the final day of the trip, Sonnet is personally involved in planning and coordination.",
      },
      {
        title: "Trusted Local Network",
        description:
          "Accommodation, transport, local guides, and on-ground activities are arranged through reliable local partners.",
      },
      {
        title: "Thoughtfully Paced Itineraries",
        description:
          "Journeys are designed for real experiences rather than rushed checklists, adapted to the group travelling.",
      },
      {
        title: "Inclusive for Every Traveller",
        description:
          "Dedicated trip formats for students, women, families, working professionals, solo travellers, and senior citizens.",
      },
      {
        title: "Transparent Communication",
        description:
          "Clear inclusions, exclusions, and personalised quotations discussed directly over WhatsApp, call, or form.",
      },
      {
        title: "Community & Companionship",
        description:
          "Small-group warmth and strangers camps that make even solo travellers feel right at home.",
      },
    ],
  },
  destinations: {
    sectionLabel: "09 / Destinations",
    heading: "Discover Travel Destinations Across India",
    cta: { label: "View All Packages", href: "/packages" },
    groups: [
      {
        region: "Northeast India",
        description: "Misty hills, living root bridges, rivers, and vibrant local cultures.",
        places: [
          { name: "Meghalaya", highlight: "Meghalaya group tours & waterfalls" },
          { name: "Assam", highlight: "Assam travel packages & wildlife" },
          { name: "Arunachal Pradesh", highlight: "Arunachal Pradesh mountain tours" },
        ],
      },
      {
        region: "Kerala",
        description: "Hill stations, backwaters, tea estates, and customised holidays.",
        places: [
          { name: "Munnar", highlight: "Munnar travel packages & tea hills" },
          { name: "Wayanad", highlight: "Wayanad group trips & forest stays" },
          { name: "Kerala Customised Holidays", highlight: "Tailor-made family & group journeys" },
        ],
      },
      {
        region: "Other Indian Destinations",
        description: "Curated domestic group tours and customised holidays across India.",
        places: [
          { name: "Kashmir", highlight: "Kashmir group tours & valleys" },
          { name: "Himachal Pradesh", highlight: "Himachal Pradesh mountain trips" },
          { name: "Rajasthan", highlight: "Rajasthan heritage holidays" },
        ],
      },
    ] as DestinationGroup[],
  },
  testimonials: {
    sectionLabel: "10 / Testimonials",
    heading: "Actual Customer Experiences",
  },
  travelMoments: {
    sectionLabel: "11 / Travel Moments",
    heading: "Previous Trip Photography & Videos",
    description:
      "Real photographs and short video highlights from past group journeys, strangers camps, and customised holidays.",
    items: [
      { id: "m1", type: "Photo", title: "Group sunrise viewpoint", location: "Meghalaya" },
      { id: "m2", type: "Photo", title: "Strangers camp campfire evening", location: "Himachal Pradesh" },
      { id: "m3", type: "Video", title: "Highlights reel from group journey", location: "Kerala" },
      { id: "m4", type: "Photo", title: "Women's only trip tea estate walk", location: "Munnar" },
      { id: "m5", type: "Photo", title: "Local community lunch stop", location: "Assam" },
      { id: "m6", type: "Video", title: "Traveller stories & candid moments", location: "Kashmir" },
    ] as TravelMomentItem[],
  },
  blogHighlights: {
    sectionLabel: "12 / Blog Highlights",
    heading: "Travel Inspiration & Destination Guides",
    cta: { label: "View All Articles", href: "/blog" },
    cardCtaLabel: "Read Article",
    items: [
      {
        slug: "best-time-to-visit-meghalaya",
        title: "Best Time to Visit Meghalaya",
        category: "Destination Guides",
        excerpt:
          "Season-by-season guide to waterfalls, living root bridges, weather, and what to expect when planning a Meghalaya trip.",
        readTime: "5 min read",
      },
      {
        slug: "things-to-know-before-joining-a-group-trip",
        title: "Things to Know Before Joining a Group Trip",
        category: "Group Travel",
        excerpt:
          "Practical tips on group etiquette, packing, itineraries, and getting the most out of travelling with a curated group.",
        readTime: "4 min read",
      },
      {
        slug: "how-strangers-camps-work",
        title: "How Strangers Camps Work",
        category: "Travel Experiences",
        excerpt:
          "Curious about joining a trip with people you haven't met yet? Here is how our strangers camps are planned and hosted.",
        readTime: "4 min read",
      },
      {
        slug: "womens-only-group-travel-what-to-expect",
        title: "Women-Only Group Travel: What to Expect",
        category: "Women's Travel",
        excerpt:
          "Everything first-time women travellers should know about safety, accommodations, group dynamics, and trip leadership.",
        readTime: "5 min read",
      },
    ] as BlogHighlightItem[],
  },
};
