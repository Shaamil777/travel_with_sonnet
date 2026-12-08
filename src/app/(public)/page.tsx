import type { Metadata } from "next";
import { HOME_PAGE_DATA } from "@/data/home";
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

export const metadata: Metadata = {
  title: HOME_PAGE_DATA.metadata.title,
  description: HOME_PAGE_DATA.metadata.description,
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <IntroductionSection />
      <FeaturedJourneysSection />
      <TravelExperiencesSection />
      <StrangersCampsSection />
      <MeetSonnetSection />
      <WhyTravelWithUsSection />
      <DestinationsSection />
      <TestimonialsSection />
      <TravelMomentsSection />
      <BlogHighlightsSection />
      <FinalCtaSection />
    </>
  );
}
