import { Suspense } from "react";
import type { Metadata } from "next";
import { PACKAGES_PAGE_DATA } from "@/data/packages";
import { getPublicPackages } from "@/lib/cmsStore";
import { PackagesIntroSection } from "@/components/public/packages/PackagesIntroSection";
import { PackagesFeaturedSection } from "@/components/public/packages/PackagesFeaturedSection";
import { PackagesCategoriesSection } from "@/components/public/packages/PackagesCategoriesSection";
import { PackagesDestinationsSection } from "@/components/public/packages/PackagesDestinationsSection";
import { PackagesFilterGrid } from "@/components/public/packages/PackagesFilterGrid";
import { CustomisedTripEnquirySection } from "@/components/public/packages/CustomisedTripEnquirySection";
import { PackagesFaqSection } from "@/components/public/packages/PackagesFaqSection";
import { FinalCtaSection } from "@/components/public/shared/FinalCtaSection";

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
