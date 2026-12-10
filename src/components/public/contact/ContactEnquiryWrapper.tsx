"use client";

import { useSearchParams } from "next/navigation";
import { PACKAGES_PAGE_DATA } from "@/data/packages";
import { CONTACT_PAGE_DATA } from "@/data/contact";
import { PackageEnquiryForm } from "@/components/public/shared/PackageEnquiryForm";

export function ContactEnquiryWrapper({ submitLabel }: { submitLabel?: string }) {
  const searchParams = useSearchParams();
  const packageSlug = searchParams.get("package");
  const matched = packageSlug
    ? PACKAGES_PAGE_DATA.packages.find((p) => p.slug === packageSlug)
    : null;
  const defaultDestination = matched
    ? `${matched.title} (${matched.destination})`
    : packageSlug ?? "";

  return (
    <PackageEnquiryForm
      key={defaultDestination}
      defaultDestination={defaultDestination}
      submitLabel={submitLabel || CONTACT_PAGE_DATA.formSection.submitLabel}
    />
  );
}
