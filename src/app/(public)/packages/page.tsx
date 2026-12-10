import { Suspense } from "react";
import type { Metadata } from "next";
import { PACKAGES_PAGE_DATA } from "@/data/packages";
import { getPublicPackages } from "@/lib/cmsStore";
import { PackagesIntroSection } from "@/components/public/PackagesIntroSection";
import { PackagesFeaturedSection } from "@/components/public/PackagesFeaturedSection";
import { PackagesCategoriesSection } from "@/components/public/PackagesCategoriesSection";
import { PackagesDestinationsSection } from "@/components/public/PackagesDestinationsSection";
import { PackagesFilterGrid } from "@/components/public/PackagesFilterGrid";
import { CustomisedTripEnquirySection } from "@/components/public/CustomisedTripEnquirySection";
import { PackagesFaqSection } from "@/components/public/PackagesFaqSection";
import { FinalCtaSection } from "@/components/public/FinalCtaSection";

export const instant = false;

export const metadata: Metadata = {
  title: PACKAGES_PAGE_DATA.metadata.title,
  description: PACKAGES_PAGE_DATA.metadata.description,
};

export default async function PackagesPage() {
  const packages = await getPublicPackages();

  return (
    <>
      <PackagesIntroSection />
      <PackagesFeaturedSection packages={packages} />
      <PackagesCategoriesSection />
      <PackagesDestinationsSection />
      <Suspense
        fallback={
          <section className="border-b border-black bg-white text-black">
            <div className="mx-auto max-w-6xl px-6 py-16 text-sm">Loading packages...</div>
          </section>
        }
      >
        <PackagesFilterGrid initialPackages={packages} />
      </Suspense>
      <CustomisedTripEnquirySection />
      <PackagesFaqSection />
      <FinalCtaSection sectionLabel={PACKAGES_PAGE_DATA.finalCtaSectionLabel} />
    </>
  );
}
