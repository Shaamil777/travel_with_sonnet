import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  appendActivity,
  formatPriceLabel,
  getCategoryTitleBySlug,
  readCmsStore,
  writeCmsStore,
} from "@/lib/cmsStore";
import { formatZodErrors, packageInputSchema } from "@/lib/cmsValidation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const store = await readCmsStore();
  const pkg = store.packages.find((p) => p.slug === slug);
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

  const store = await readCmsStore();
  const index = store.packages.findIndex((p) => p.slug === slug);
  if (index === -1) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  if (
    parsed.data.slug !== slug &&
    store.packages.some((p) => p.slug === parsed.data.slug)
  ) {
    return NextResponse.json(
      {
        error: "Slug already in use",
        fieldErrors: { slug: "Another package already uses this URL slug." },
      },
      { status: 409 },
    );
  }

  const existing = store.packages[index];
  const category = getCategoryTitleBySlug(parsed.data.categorySlug);
  const startingPrice = parsed.data.startingPrice ?? null;

  const updated = {
    ...existing,
    slug: parsed.data.slug,
    title: parsed.data.title,
    destination: parsed.data.destination,
    region: parsed.data.region,
    duration: parsed.data.duration,
    category,
    categorySlug: parsed.data.categorySlug,
    isStrangersCamp: parsed.data.isStrangersCamp,
    isFeatured: parsed.data.isFeatured,
    upcomingDeparture: parsed.data.upcomingDeparture || undefined,
    startingPrice,
    priceLabel: formatPriceLabel(startingPrice),
    status: parsed.data.status,
    summary: parsed.data.summary,
    groupType: parsed.data.isStrangersCamp
      ? `${category} (Open to Solo Travellers & Strangers Camp)`
      : category,
    overview: parsed.data.overview,
    itinerary: parsed.data.itinerary,
    gallery:
      parsed.data.galleryImages.length > 0 ? parsed.data.galleryImages : existing.gallery,
    inclusions: parsed.data.inclusions,
    exclusions: parsed.data.exclusions,
    importantInfo: parsed.data.importantInfo,
    featuredImage: parsed.data.featuredImage,
    featuredImageAlt: parsed.data.featuredImageAlt,
    faqs: parsed.data.faqs,
    publishDate: parsed.data.publishDate || undefined,
    seo: parsed.data.seo,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  store.packages[index] = updated;
  appendActivity(store, `Updated Package (${updated.status})`, updated.title, auth.user.name);
  await writeCmsStore(store);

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
  const store = await readCmsStore();
  const target = store.packages.find((p) => p.slug === slug);
  if (!target) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  store.packages = store.packages.filter((p) => p.slug !== slug);
  appendActivity(store, "Deleted Package", target.title, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath(`/packages/${slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ deleted: slug });
}
