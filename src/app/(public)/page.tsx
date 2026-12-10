import type { Metadata } from "next";
import { HOME_PAGE_DATA } from "@/data/home";
import {
  getActiveHeroBanners,
  getCmsPage,
  getPublicBlogPosts,
  getPublicPackages,
} from "@/lib/cmsStore";
import { HeroSection } from "@/components/public/HeroSection";
import { IntroductionSection } from "@/components/public/IntroductionSection";
import { FeaturedJourneysSection } from "@/components/public/FeaturedJourneysSection";
import { TravelExperiencesSection } from "@/components/public/TravelExperiencesSection";
import { StrangersCampsSection } from "@/components/public/StrangersCampsSection";
import { MeetSonnetSection } from "@/components/public/MeetSonnetSection";
import { WhyTravelWithUsSection } from "@/components/public/WhyTravelWithUsSection";
import { DestinationsSection } from "@/components/public/DestinationsSection";
import { TestimonialsSection } from "@/components/public/TestimonialsSection";
import { TravelMomentsSection } from "@/components/public/TravelMomentsSection";
import { BlogHighlightsSection } from "@/components/public/BlogHighlightsSection";
import { FinalCtaSection } from "@/components/public/FinalCtaSection";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const homePage = await getCmsPage("home");
  return {
    title: homePage?.seo.metaTitle || HOME_PAGE_DATA.metadata.title,
    description: homePage?.seo.metaDescription || HOME_PAGE_DATA.metadata.description,
  };
}

export default async function HomePage() {
  const [homePage, banners, packages, posts] = await Promise.all([
    getCmsPage("home"),
    getActiveHeroBanners(),
    getPublicPackages(),
    getPublicBlogPosts(),
  ]);

  const hc = homePage?.status === "Published" ? homePage.homeContent : undefined;

  return (
    <>
      <HeroSection banner={banners[0] ?? null} cmsHero={hc?.hero} />
      <IntroductionSection data={hc?.introduction} />
      <FeaturedJourneysSection packages={packages} />
      <TravelExperiencesSection />
      <StrangersCampsSection data={hc?.strangersCamps} />
      <MeetSonnetSection data={hc?.meetSonnet} />
      <WhyTravelWithUsSection data={hc?.whyTravelWithUs} />
      <DestinationsSection data={hc?.destinations} />
      <TestimonialsSection data={hc?.testimonials} />
      <TravelMomentsSection data={hc?.travelMoments} />
      <BlogHighlightsSection posts={posts} />
      <FinalCtaSection data={hc?.finalCta} />
    </>
  );
}
