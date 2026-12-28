import type { CmsBanner, CmsPackage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CmsBannerItem } from "@/data/cms";
import type { ItineraryDay } from "@/data/package-details";
import type { CmsPackageStatus, StoredPackage, StoredSeo } from "@/lib/cmsStore";

export const CMS_PUBLIC_PACKAGE_STATUSES: CmsPackageStatus[] = [
  "Published",
  "Upcoming",
  "Fully booked",
  "Completed",
];

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function asSeo(value: unknown): StoredSeo {
  const obj = value && typeof value === "object" ? (value as Partial<StoredSeo>) : {};
  return {
    metaTitle: obj.metaTitle ?? "",
    metaDescription: obj.metaDescription ?? "",
    metaKeywords: obj.metaKeywords ?? "",
    canonicalUrl: obj.canonicalUrl ?? "",
    ogTitle: obj.ogTitle ?? "",
    ogDescription: obj.ogDescription ?? "",
    ogImage: obj.ogImage ?? "",
  };
}

function asTripLeader(value: unknown): StoredPackage["tripLeader"] {
  const obj =
    value && typeof value === "object" ? (value as Partial<StoredPackage["tripLeader"]>) : {};
  return {
    name: obj.name ?? "",
    role: obj.role ?? "",
    description: obj.description ?? "",
  };
}

export function mapDbPackageToStored(row: CmsPackage): StoredPackage {
  return {
    slug: row.slug,
    title: row.title,
    destination: row.destination,
    region: row.region as StoredPackage["region"],
    duration: row.duration,
    category: row.category,
    categorySlug: row.categorySlug,
    isStrangersCamp: row.isStrangersCamp,
    isFeatured: row.isFeatured,
    upcomingDeparture: row.upcomingDeparture ?? undefined,
    startingPrice: row.startingPrice ?? null,
    priceLabel: row.priceLabel,
    status: row.status as CmsPackageStatus,
    summary: row.summary,
    groupType: row.groupType,
    overview: asStringArray(row.overview),
    itinerary: Array.isArray(row.itinerary) ? (row.itinerary as unknown as ItineraryDay[]) : [],
    gallery: Array.isArray(row.gallery)
      ? (row.gallery as unknown as StoredPackage["gallery"])
      : [],
    inclusions: asStringArray(row.inclusions),
    exclusions: asStringArray(row.exclusions),
    importantInfo: asStringArray(row.importantInfo),
    featuredImage: row.featuredImage,
    featuredImageAlt: row.featuredImageAlt,
    tripLeader: asTripLeader(row.tripLeader),
    faqs: Array.isArray(row.faqs) ? (row.faqs as unknown as StoredPackage["faqs"]) : [],
    publishDate: row.publishDate ?? undefined,
    seo: asSeo(row.seo),
    updatedAt: row.updatedAt.toISOString().slice(0, 10),
  };
}

export function mapDbBannerToItem(row: CmsBanner): CmsBannerItem {
  return {
    id: row.id,
    headline: row.headline,
    subheadline: row.subheadline,
    ctaText: row.ctaText,
    ctaLink: row.ctaLink,
    desktopImage: row.desktopImage,
    mobileImage: row.mobileImage,
    altText: row.altText,
    active: row.active,
  };
}

export async function listCmsPackages(): Promise<StoredPackage[]> {
  const rows = await prisma.cmsPackage.findMany({
    orderBy: [{ createdAt: "desc" }],
  });
  return rows.map(mapDbPackageToStored);
}

export async function getCmsPackageBySlug(slug: string): Promise<StoredPackage | null> {
  const row = await prisma.cmsPackage.findUnique({ where: { slug } });
  return row ? mapDbPackageToStored(row) : null;
}

export async function listPublicCmsPackages(): Promise<StoredPackage[]> {
  const rows = await prisma.cmsPackage.findMany({
    where: { status: { in: CMS_PUBLIC_PACKAGE_STATUSES } },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
  });
  return rows.map(mapDbPackageToStored);
}

export async function getPublicCmsPackageBySlug(slug: string): Promise<StoredPackage | null> {
  const row = await prisma.cmsPackage.findFirst({
    where: {
      slug,
      status: { in: CMS_PUBLIC_PACKAGE_STATUSES },
    },
  });
  return row ? mapDbPackageToStored(row) : null;
}

export async function listCmsBanners(): Promise<CmsBannerItem[]> {
  const rows = await prisma.cmsBanner.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(mapDbBannerToItem);
}

export async function listActiveCmsBanners(): Promise<CmsBannerItem[]> {
  const rows = await prisma.cmsBanner.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(mapDbBannerToItem);
}

export async function getCmsBannerById(id: string): Promise<CmsBannerItem | null> {
  const row = await prisma.cmsBanner.findUnique({ where: { id } });
  return row ? mapDbBannerToItem(row) : null;
}
