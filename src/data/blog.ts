export const BLOG_CATEGORIES = [
  "Destination Guides",
  "Travel Experiences",
  "Group Travel",
  "Women's Travel",
  "Family Travel",
  "Educational Travel",
  "Travel Tips",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface BlogArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface BlogArticle {
  slug: string;
  title: string;
  category: BlogCategory;
  author: string;
  publishedDate: string;
  readTime: string;
  excerpt: string;
  introduction: string;
  featuredImageCaption: string;
  sections: BlogArticleSection[];
  supportingPhotos: string[];
  practicalTips: string[];
  relatedPackageSlugs: string[];
}

export const BLOG_PAGE_DATA = {
  metadata: {
    title: "Travel Blog & Destination Guides | Travel with Sonnet",
    description:
      "Destination guides, group travel tips, strangers camp insights, women's travel advice, and family holiday ideas across India.",
  },
  intro: {
    sectionLabel: "01 / Blog Introduction",
    heading: "Travel Guides, Stories & Practical Tips",
    description:
      "Helpful destination guides, packing checklists, and honest insights on group travel, strangers camps, women-only journeys, and customised family holidays across India.",
  },
  grid: {
    sectionLabel: "02 / Editorial Categories & Articles",
    heading: "Browse Articles by Category",
    allCategoriesLabel: "All Categories",
    searchPlaceholder: "Search articles, destinations, or travel tips...",
    emptyStateTitle: "No articles match your filter.",
    emptyStateButton: "Show All Articles",
    readArticleLabel: "Read Article",
  },
  finalCtaSectionLabel: "03 / Plan Your Journey CTA",
  articles: [
    {
      slug: "best-time-to-visit-meghalaya",
      title: "Best Time to Visit Meghalaya",
      category: "Destination Guides",
      author: "Sonnet",
      publishedDate: "2026-11-15",
      readTime: "5 min read",
      excerpt:
        "Season-by-season guide to waterfalls, living root bridges, weather, and what to expect when planning a Meghalaya trip.",
      introduction:
        "Meghalaya looks completely different depending on when you travel. From crystal-clear rivers in winter to dramatic waterfalls during the monsoon, choosing the right window makes your journey much smoother.",
      featuredImageCaption: "Meghalaya misty hills and waterfall landscape",
      sections: [
        {
          id: "winter-and-post-monsoon",
          heading: "October to February: Clear Skies & Umngot River",
          paragraphs: [
            "Post-monsoon and winter months bring pleasant daytime temperatures, clear roads, and the famous glass-like clarity of the Umngot River in Dawki.",
            "This is the most comfortable season for group journeys, family trips, and first-time visitors to Northeast India.",
          ],
        },
        {
          id: "spring-and-early-summer",
          heading: "March to May: Warm Days & Trekking Trails",
          paragraphs: [
            "Spring offers mild mountain weather before heavy rains arrive, making trails like the Double Decker Living Root Bridge in Nongriat easier to navigate.",
          ],
        },
        {
          id: "monsoon-season",
          heading: "June to September: Peak Waterfalls & Rain",
          paragraphs: [
            "Monsoon transforms Cherrapunji and Mawsynram into lush green valleys with roaring waterfalls, though travellers should plan for wet trails and flexible sightseeing.",
          ],
        },
      ],
      supportingPhotos: [
        "Shillong & Umiam Lake morning view",
        "Nongriat Double Decker Living Root Bridge trail",
        "Dawki Umngot River boat stop",
      ],
      practicalTips: [
        "Carry comfortable non-slip walking shoes for stone steps and forest trails.",
        "Pack a light rain jacket even outside peak monsoon months.",
        "Keep buffer time for hill road drives between Guwahati, Shillong, and Sohra.",
      ],
      relatedPackageSlugs: ["meghalaya-group-journey", "assam-arunachal-educational-tour"],
    },
    {
      slug: "things-to-know-before-joining-a-group-trip",
      title: "Things to Know Before Joining a Group Trip",
      category: "Group Travel",
      author: "Sonnet",
      publishedDate: "2026-11-10",
      readTime: "4 min read",
      excerpt:
        "Practical tips on group etiquette, packing, itineraries, and getting the most out of travelling with a curated group.",
      introduction:
        "Joining an organised group trip takes away the stress of bookings and logistics, while giving you built-in company along the way. Knowing what to expect helps you enjoy the experience from day one.",
      featuredImageCaption: "Group of travellers sharing a scenic viewpoint",
      sections: [
        {
          id: "how-group-pacing-works",
          heading: "Understanding Group Pacing & Flexibility",
          paragraphs: [
            "A well-led group trip balances planned highlights with enough breathing room so nobody feels rushed.",
            "Being punctual for morning departures keeps the whole group relaxed and on schedule.",
          ],
        },
        {
          id: "room-sharing-and-comfort",
          heading: "Accommodation & Shared Spaces",
          paragraphs: [
            "Clarify sharing preferences before departure. Personalised group planning makes it easy to accommodate solo travellers, friends, or pairs comfortably.",
          ],
        },
      ],
      supportingPhotos: [
        "Morning group briefing before departure",
        "Shared local meal during a road trip",
      ],
      practicalTips: [
        "Pack light so loading and unloading group vehicles stays effortless.",
        "Speak with the trip leader beforehand about dietary needs or medical notes.",
        "Stay open to conversations—shared bus rides and dinners are where friendships start.",
      ],
      relatedPackageSlugs: ["meghalaya-group-journey", "himachal-strangers-camp"],
    },
    {
      slug: "what-to-pack-for-a-northeast-india-trip",
      title: "What to Pack for a Northeast India Trip",
      category: "Travel Tips",
      author: "Sonnet",
      publishedDate: "2026-11-05",
      readTime: "4 min read",
      excerpt:
        "Essential clothing layers, footwear, documents, and daypack checklist for travelling comfortably across Northeast India.",
      introduction:
        "Weather in Northeast India can shift from sunny afternoons to misty, cool evenings within hours. Smart layering and practical footwear make all the difference.",
      featuredImageCaption: "Travel daypack and mountain road in Northeast India",
      sections: [
        {
          id: "clothing-layers",
          heading: "Clothing & Weather Layers",
          paragraphs: [
            "Pack breathable base layers, a warm fleece or light jacket for evenings, and a compact waterproof rain shell.",
          ],
        },
        {
          id: "documents-and-essentials",
          heading: "IDs, Permits & Daypack Essentials",
          paragraphs: [
            "Carry original government photo IDs, photocopies for regional permits (such as Arunachal Pradesh ILP where applicable), a power bank, and reusable water bottle.",
          ],
        },
      ],
      supportingPhotos: [
        "Layered mountain clothing example",
        "Essential daypack items for hill treks",
      ],
      practicalTips: [
        "Keep cash handy for remote villages and local markets with limited network.",
        "Use a small daypack for daily excursions so main luggage stays at the hotel.",
      ],
      relatedPackageSlugs: ["meghalaya-group-journey", "assam-arunachal-educational-tour"],
    },
    {
      slug: "how-strangers-camps-work",
      title: "How Strangers Camps Work",
      category: "Travel Experiences",
      author: "Sonnet",
      publishedDate: "2026-10-28",
      readTime: "4 min read",
      excerpt:
        "Curious about joining a trip with people you haven't met yet? Here is how our strangers camps are planned and hosted.",
      introduction:
        "Waiting for friends' schedules to match often means trips never happen. Strangers Camps solve that by bringing together solo travellers and small groups on a personally led journey.",
      featuredImageCaption: "Campfire gathering with new travel companions",
      sections: [
        {
          id: "who-joins-strangers-camps",
          heading: "Who Joins a Strangers Camp?",
          paragraphs: [
            "Working professionals, solo explorers, students, and anyone looking for a respectful, warm group to travel with.",
          ],
        },
        {
          id: "role-of-the-trip-leader",
          heading: "How Sonnet Hosts the Group",
          paragraphs: [
            "From pre-trip introductions to shared meals and icebreaker conversations on day one, Sonnet ensures every traveller feels included and safe.",
          ],
        },
      ],
      supportingPhotos: [
        "Day-one welcome circle",
        "Group hike through mountain trails",
      ],
      practicalTips: [
        "Ask about the expected group size and age mix during your enquiry call.",
        "Come with an open mind—most travellers are joining solo for the first time too.",
      ],
      relatedPackageSlugs: ["himachal-strangers-camp", "meghalaya-group-journey"],
    },
    {
      slug: "best-destinations-for-a-family-trip-in-india",
      title: "Best Destinations for a Family Trip in India",
      category: "Family Travel",
      author: "Sonnet",
      publishedDate: "2026-10-20",
      readTime: "5 min read",
      excerpt:
        "Top family-friendly Indian destinations offering comfortable stays, scenic variety, and relaxed pacing for all age groups.",
      introduction:
        "Planning a trip that works equally well for children, parents, and grandparents requires choosing destinations with good road connectivity, comfortable stays, and flexible itineraries.",
      featuredImageCaption: "Family holiday view in Kerala and Kashmir valleys",
      sections: [
        {
          id: "kerala-hills-and-backwaters",
          heading: "Kerala: Munnar, Wayanad & Backwaters",
          paragraphs: [
            "Short scenic drives, calm resorts, wildlife sanctuaries, and gentle sightseeing make Kerala ideal for multi-generational families.",
          ],
        },
        {
          id: "kashmir-and-rajasthan",
          heading: "Kashmir & Rajasthan: Valleys and Heritage",
          paragraphs: [
            "Kashmir offers meadows, shikara rides, and mountain views, while Rajasthan pairs cultural palaces with easy winter weather.",
          ],
        },
      ],
      supportingPhotos: [
        "Munnar tea gardens vista",
        "Srinagar Dal Lake family boat ride",
      ],
      practicalTips: [
        "Avoid packing too many hotel changes into a short family holiday.",
        "Customise daily start times around kids and older family members.",
      ],
      relatedPackageSlugs: ["kashmir-family-custom-holiday", "kerala-customised-family-getaway"],
    },
    {
      slug: "womens-only-group-travel-what-to-expect",
      title: "Women-Only Group Travel: What to Expect",
      category: "Women's Travel",
      author: "Sonnet",
      publishedDate: "2026-10-12",
      readTime: "5 min read",
      excerpt:
        "Everything first-time women travellers should know about safety, accommodations, group dynamics, and trip leadership.",
      introduction:
        "Women-only group trips create a relaxed, supportive space where women of different ages and backgrounds can explore new places confidently without worrying about logistics.",
      featuredImageCaption: "Women's only group walk through tea estates",
      sections: [
        {
          id: "safety-and-vetted-stays",
          heading: "Vetted Stays, Transport & Personal Leadership",
          paragraphs: [
            "Every stay and local transport partner is selected through Sonnet's trusted network, and Sonnet personally leads the group on the road.",
          ],
        },
        {
          id: "supportive-group-vibe",
          heading: "A Welcoming Space for First-Time Solo Travellers",
          paragraphs: [
            "Many participants join on their own and leave with close friends who plan future trips together.",
          ],
        },
      ],
      supportingPhotos: [
        "Munnar women's group morning walk",
        "Evening tea and group conversations",
      ],
      practicalTips: [
        "Reach out to Sonnet directly before booking to ask any comfort or itinerary questions.",
        "Share room-pairing or dietary preferences early during registration.",
      ],
      relatedPackageSlugs: ["munnar-wayanad-womens-retreat", "meghalaya-group-journey"],
    },
    {
      slug: "planning-a-safe-school-and-college-tour",
      title: "Planning a Safe & Meaningful School or College Tour",
      category: "Educational Travel",
      author: "Sonnet",
      publishedDate: "2026-10-02",
      readTime: "4 min read",
      excerpt:
        "How educational institutions can coordinate safe, engaging, and smoothly managed student tours across India.",
      introduction:
        "Student tours work best when safety protocols, structured learning stops, reliable group transport, and clear communication with faculty are planned well in advance.",
      featuredImageCaption: "Student educational tour group",
      sections: [
        {
          id: "structured-student-itineraries",
          heading: "Balancing Learning, Safety & Fun",
          paragraphs: [
            "Combining heritage sites, nature trails, and local cultural interactions keeps student groups engaged while maintaining clear supervision.",
          ],
        },
      ],
      supportingPhotos: ["Student group heritage visit"],
      practicalTips: [
        "Finalise student counts and faculty coordinators early for smooth hotel and transport allocation.",
        "Share emergency contact lists and dietary requirements ahead of departure.",
      ],
      relatedPackageSlugs: ["assam-arunachal-educational-tour", "wayanad-corporate-team-retreat"],
    },
  ] as BlogArticle[],
};
