import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCmsPackageBySlug, mapDbPackageToStored } from "@/lib/cmsDb";
import { formatPriceLabel, getCategoryTitleBySlug } from "@/lib/cmsStore";
import { formatZodErrors, packageInputSchema } from "@/lib/cmsValidation";

const packagePatchSchema = packageInputSchema.partial();

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const pkg = await getCmsPackageBySlug(slug);
  if (!pkg) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }
  return NextResponse.json({ package: pkg });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = packageInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const existing = await prisma.cmsPackage.findUnique({ where: { slug } });
  if (!existing) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  if (parsed.data.slug !== slug) {
    const conflict = await prisma.cmsPackage.findUnique({
      where: { slug: parsed.data.slug },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        {
          error: "Slug already in use",
          fieldErrors: { slug: "Another package already uses this URL slug." },
        },
        { status: 409 },
      );
    }
  }

  const category = getCategoryTitleBySlug(parsed.data.categorySlug);
  const startingPrice = parsed.data.startingPrice ?? null;

  const updatedRow = await prisma.cmsPackage.update({
    where: { id: existing.id },
    data: {
      slug: parsed.data.slug,
      title: parsed.data.title,
      destination: parsed.data.destination,
      region: parsed.data.region,
      duration: parsed.data.duration,
      category,
      categorySlug: parsed.data.categorySlug,
      isStrangersCamp: parsed.data.isStrangersCamp,
      isFeatured: parsed.data.isFeatured,
      upcomingDeparture: parsed.data.upcomingDeparture || null,
      startingPrice,
      priceLabel: formatPriceLabel(startingPrice),
      status: parsed.data.status,
      summary: parsed.data.summary,
      groupType: parsed.data.isStrangersCamp
        ? `${category} (Open to Solo Travellers & Strangers Camp)`
        : category,
      overview: parsed.data.overview as Prisma.InputJsonValue,
      itinerary: parsed.data.itinerary as unknown as Prisma.InputJsonValue,
      gallery: (parsed.data.galleryImages.length > 0
        ? parsed.data.galleryImages
        : existing.gallery) as Prisma.InputJsonValue,
      inclusions: parsed.data.inclusions as Prisma.InputJsonValue,
      exclusions: parsed.data.exclusions as Prisma.InputJsonValue,
      importantInfo: parsed.data.importantInfo as Prisma.InputJsonValue,
      featuredImage: parsed.data.featuredImage,
      featuredImageAlt: parsed.data.featuredImageAlt,
      faqs: parsed.data.faqs as unknown as Prisma.InputJsonValue,
      publishDate: parsed.data.publishDate || null,
      seo: parsed.data.seo as Prisma.InputJsonValue,
    },
  });

  const updated = mapDbPackageToStored(updatedRow);

  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath(`/packages/${slug}`);
  revalidatePath(`/packages/${updated.slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ package: updated });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = packagePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const existing = await prisma.cmsPackage.findUnique({ where: { slug } });
  if (!existing) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  const data = parsed.data;
  if (data.slug && data.slug !== slug) {
    const conflict = await prisma.cmsPackage.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        {
          error: "Slug already in use",
          fieldErrors: { slug: "Another package already uses this URL slug." },
        },
        { status: 409 },
      );
    }
  }

  const updateData: Prisma.CmsPackageUpdateInput = {};

  if (data.slug !== undefined) updateData.slug = data.slug;
  if (data.title !== undefined) updateData.title = data.title;
  if (data.destination !== undefined) updateData.destination = data.destination;
  if (data.region !== undefined) updateData.region = data.region;
  if (data.duration !== undefined) updateData.duration = data.duration;
  if (data.categorySlug !== undefined) {
    const category = getCategoryTitleBySlug(data.categorySlug);
    const isStrangers = data.isStrangersCamp ?? existing.isStrangersCamp;
    updateData.categorySlug = data.categorySlug;
    updateData.category = category;
    updateData.groupType = isStrangers
      ? `${category} (Open to Solo Travellers & Strangers Camp)`
      : category;
  } else if (data.isStrangersCamp !== undefined) {
    updateData.groupType = data.isStrangersCamp
      ? `${existing.category} (Open to Solo Travellers & Strangers Camp)`
      : existing.category;
  }
  if (data.isStrangersCamp !== undefined) updateData.isStrangersCamp = data.isStrangersCamp;
  if (data.isFeatured !== undefined) updateData.isFeatured = data.isFeatured;
  if (data.upcomingDeparture !== undefined) {
    updateData.upcomingDeparture = data.upcomingDeparture || null;
  }
  if (data.startingPrice !== undefined) {
    const nextPrice = data.startingPrice ?? null;
    updateData.startingPrice = nextPrice;
    updateData.priceLabel = formatPriceLabel(nextPrice);
  }
  if (data.status !== undefined) updateData.status = data.status;
  if (data.summary !== undefined) updateData.summary = data.summary;
  if (data.overview !== undefined) updateData.overview = data.overview as Prisma.InputJsonValue;
  if (data.itinerary !== undefined) {
    updateData.itinerary = data.itinerary as unknown as Prisma.InputJsonValue;
  }
  if (data.galleryImages !== undefined && data.galleryImages.length > 0) {
    updateData.gallery = data.galleryImages as Prisma.InputJsonValue;
  }
  if (data.inclusions !== undefined) {
    updateData.inclusions = data.inclusions as Prisma.InputJsonValue;
  }
  if (data.exclusions !== undefined) {
    updateData.exclusions = data.exclusions as Prisma.InputJsonValue;
  }
  if (data.importantInfo !== undefined) {
    updateData.importantInfo = data.importantInfo as Prisma.InputJsonValue;
  }
  if (data.featuredImage !== undefined) updateData.featuredImage = data.featuredImage;
  if (data.featuredImageAlt !== undefined) updateData.featuredImageAlt = data.featuredImageAlt;
  if (data.faqs !== undefined) updateData.faqs = data.faqs as unknown as Prisma.InputJsonValue;
  if (data.publishDate !== undefined) updateData.publishDate = data.publishDate || null;
  if (data.seo !== undefined) updateData.seo = data.seo as Prisma.InputJsonValue;

  const updatedRow = await prisma.cmsPackage.update({
    where: { id: existing.id },
    data: updateData,
  });
  const updated = mapDbPackageToStored(updatedRow);

  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath(`/packages/${slug}`);
  revalidatePath(`/packages/${updated.slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ package: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const target = await prisma.cmsPackage.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!target) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  await prisma.cmsPackage.delete({ where: { id: target.id } });

  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath(`/packages/${slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ deleted: slug });
}
