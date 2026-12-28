import { PrismaClient, type Prisma } from "@prisma/client";
import { PACKAGES_PAGE_DATA, type TravelPackageItem } from "../src/data/packages";
import { getPackageDetailBySlug } from "../src/data/package-details";
import { CMS_INITIAL_BANNERS } from "../src/data/cms";
import { SITE_DATA } from "../src/data/site";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CMS packages and banners into PostgreSQL...");

  let createdPackages = 0;
  let existingPackages = 0;

  for (const pkg of PACKAGES_PAGE_DATA.packages as TravelPackageItem[]) {
    const detail = getPackageDetailBySlug(pkg.slug);
    if (!detail) {
      console.warn(`Skipping package "${pkg.slug}" — no detail found in package-details.ts`);
      continue;
    }

    const before = await prisma.cmsPackage.findUnique({
      where: { slug: detail.slug },
      select: { id: true },
    });

    await prisma.cmsPackage.upsert({
      where: { slug: detail.slug },
      update: {},
      create: {
        slug: detail.slug,
        title: detail.title,
        destination: detail.destination,
        region: detail.region,
        duration: detail.duration,
        category: detail.category,
        categorySlug: detail.categorySlug,
        isStrangersCamp: Boolean(detail.isStrangersCamp),
        isFeatured: Boolean(detail.isFeatured),
        upcomingDeparture: detail.upcomingDeparture ?? null,
        startingPrice: null,
        priceLabel: detail.priceLabel,
        status: detail.status,
        summary: detail.summary,
        groupType: detail.groupType,
        overview: detail.overview as Prisma.InputJsonValue,
        itinerary: detail.itinerary as unknown as Prisma.InputJsonValue,
        gallery: detail.gallery.map((g) => ({
          ...g,
          url: "",
        })) as Prisma.InputJsonValue,
        inclusions: detail.inclusions as Prisma.InputJsonValue,
        exclusions: detail.exclusions as Prisma.InputJsonValue,
        importantInfo: detail.importantInfo as Prisma.InputJsonValue,
        featuredImage: "",
        featuredImageAlt: `${detail.destination} travel package cover photo`,
        tripLeader: detail.tripLeader as unknown as Prisma.InputJsonValue,
        faqs: detail.faqs as unknown as Prisma.InputJsonValue,
        publishDate: null,
        seo: {
          metaTitle: `${detail.title} | ${SITE_DATA.brandName}`,
          metaDescription: detail.summary,
          metaKeywords: `${detail.destination}, ${detail.category}`,
          canonicalUrl: `https://${SITE_DATA.domain}/packages/${detail.slug}`,
          ogTitle: detail.title,
          ogDescription: detail.summary,
          ogImage: "",
        } as Prisma.InputJsonValue,
      },
    });

    if (before) {
      existingPackages += 1;
    } else {
      createdPackages += 1;
    }
  }

  let createdBanners = 0;
  let existingBanners = 0;

  for (const [index, banner] of CMS_INITIAL_BANNERS.entries()) {
    const before = await prisma.cmsBanner.findUnique({
      where: { id: banner.id },
      select: { id: true },
    });

    await prisma.cmsBanner.upsert({
      where: { id: banner.id },
      update: {},
      create: {
        id: banner.id,
        headline: banner.headline,
        subheadline: banner.subheadline,
        ctaText: banner.ctaText,
        ctaLink: banner.ctaLink,
        desktopImage: banner.desktopImage,
        mobileImage: banner.mobileImage,
        altText: banner.altText,
        active: banner.active,
        sortOrder: index,
      },
    });

    if (before) {
      existingBanners += 1;
    } else {
      createdBanners += 1;
    }
  }

  const [totalPackages, totalBanners] = await Promise.all([
    prisma.cmsPackage.count(),
    prisma.cmsBanner.count(),
  ]);

  console.log(
    `Packages: ${createdPackages} created, ${existingPackages} already existed (total in DB: ${totalPackages}).`,
  );
  console.log(
    `Banners: ${createdBanners} created, ${existingBanners} already existed (total in DB: ${totalBanners}).`,
  );
}

main()
  .catch((err) => {
    console.error("Failed to seed CMS data:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
