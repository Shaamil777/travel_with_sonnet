import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listCmsPackages, mapDbPackageToStored } from "@/lib/cmsDb";
import { buildPackageDefaults, formatPriceLabel } from "@/lib/cmsStore";
import { formatZodErrors, packageInputSchema } from "@/lib/cmsValidation";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";

export async function GET() {
  try {
    const packages = await listCmsPackages();
    return NextResponse.json({ packages });
  } catch (error) {
    console.error("Failed to fetch CMS packages:", error);
    return NextResponse.json({ error: "Failed to load packages" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = packageInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const existing = await prisma.cmsPackage.findUnique({
    where: { slug: parsed.data.slug },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      {
        error: "A package with this slug already exists",
        fieldErrors: { slug: "This URL slug is already in use. Choose a unique slug." },
      },
      { status: 409 },
    );
  }

  const defaults = buildPackageDefaults({
    title: parsed.data.title,
    destination: parsed.data.destination,
    categorySlug: parsed.data.categorySlug,
    isStrangersCamp: parsed.data.isStrangersCamp,
  });

  const startingPrice = parsed.data.startingPrice ?? null;
  const gallery =
    parsed.data.galleryImages.length > 0
      ? parsed.data.galleryImages
      : [{ id: "g1", url: "", caption: `${parsed.data.destination} — Highlight` }];
  const faqs = parsed.data.faqs.length > 0 ? parsed.data.faqs : defaults.faqs;

  const created = await prisma.cmsPackage.create({
    data: {
      slug: parsed.data.slug,
      title: parsed.data.title,
      destination: parsed.data.destination,
      region: parsed.data.region,
      duration: parsed.data.duration,
      category: defaults.category,
      categorySlug: parsed.data.categorySlug,
      isStrangersCamp: parsed.data.isStrangersCamp,
      isFeatured: parsed.data.isFeatured,
      upcomingDeparture: parsed.data.upcomingDeparture || null,
      startingPrice,
      priceLabel: formatPriceLabel(startingPrice),
      status: parsed.data.status,
      summary: parsed.data.summary,
      groupType: defaults.groupType,
      overview: parsed.data.overview as Prisma.InputJsonValue,
      itinerary: parsed.data.itinerary as unknown as Prisma.InputJsonValue,
      gallery: gallery as Prisma.InputJsonValue,
      inclusions: parsed.data.inclusions as Prisma.InputJsonValue,
      exclusions: parsed.data.exclusions as Prisma.InputJsonValue,
      importantInfo: parsed.data.importantInfo as Prisma.InputJsonValue,
      featuredImage: parsed.data.featuredImage,
      featuredImageAlt: parsed.data.featuredImageAlt,
      tripLeader: defaults.tripLeader as unknown as Prisma.InputJsonValue,
      faqs: faqs as unknown as Prisma.InputJsonValue,
      publishDate: parsed.data.publishDate || null,
      seo: parsed.data.seo as Prisma.InputJsonValue,
    },
  });

  const newPackage = mapDbPackageToStored(created);

  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath(`/packages/${newPackage.slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ package: newPackage }, { status: 201 });
}

const bulkActionSchema = z.object({
  action: z.enum(["setStatus", "delete", "duplicate", "toggleFeatured"]),
  slugs: z.array(z.string().min(1)).min(1),
  status: z.enum(CMS_PACKAGE_STATUSES).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = bulkActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid bulk action", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const { action, slugs, status } = parsed.data;

  if (action === "delete") {
    await prisma.cmsPackage.deleteMany({
      where: { slug: { in: slugs } },
    });
  } else if (action === "setStatus" && status) {
    await prisma.cmsPackage.updateMany({
      where: { slug: { in: slugs } },
      data: { status },
    });
  } else if (action === "toggleFeatured") {
    const targets = await prisma.cmsPackage.findMany({
      where: { slug: { in: slugs } },
      select: { id: true, isFeatured: true },
    });
    if (targets.length > 0) {
      await prisma.$transaction(
        targets.map((target) =>
          prisma.cmsPackage.update({
            where: { id: target.id },
            data: { isFeatured: !target.isFeatured },
          }),
        ),
      );
    }
  } else if (action === "duplicate") {
    const source = await prisma.cmsPackage.findUnique({
      where: { slug: slugs[0] },
    });
    if (!source) {
      return NextResponse.json({ error: "Source package not found" }, { status: 404 });
    }
    const copySlug = `${source.slug}-copy-${Date.now().toString().slice(-4)}`;
    await prisma.cmsPackage.create({
      data: {
        slug: copySlug,
        title: `${source.title} (Copy)`,
        destination: source.destination,
        region: source.region,
        duration: source.duration,
        category: source.category,
        categorySlug: source.categorySlug,
        isStrangersCamp: source.isStrangersCamp,
        isFeatured: source.isFeatured,
        upcomingDeparture: source.upcomingDeparture,
        startingPrice: source.startingPrice,
        priceLabel: source.priceLabel,
        status: "Draft",
        summary: source.summary,
        groupType: source.groupType,
        overview: source.overview as Prisma.InputJsonValue,
        itinerary: source.itinerary as Prisma.InputJsonValue,
        gallery: source.gallery as Prisma.InputJsonValue,
        inclusions: source.inclusions as Prisma.InputJsonValue,
        exclusions: source.exclusions as Prisma.InputJsonValue,
        importantInfo: source.importantInfo as Prisma.InputJsonValue,
        featuredImage: source.featuredImage,
        featuredImageAlt: source.featuredImageAlt,
        tripLeader: source.tripLeader as Prisma.InputJsonValue,
        faqs: source.faqs as Prisma.InputJsonValue,
        publishDate: source.publishDate,
        seo: source.seo as Prisma.InputJsonValue,
      },
    });
  }

  const packages = await listCmsPackages();

  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ packages });
}
