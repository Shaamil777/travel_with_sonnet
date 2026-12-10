import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  appendActivity,
  buildPackageDefaults,
  formatPriceLabel,
  readCmsStore,
  writeCmsStore,
  type CmsPackageStatus,
  type StoredPackage,
} from "@/lib/cmsStore";
import { formatZodErrors, packageInputSchema } from "@/lib/cmsValidation";
import { CMS_PACKAGE_STATUSES } from "@/data/cms";

export async function GET() {
  const store = await readCmsStore();
  return NextResponse.json({ packages: store.packages });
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

  const store = await readCmsStore();
  if (store.packages.some((p) => p.slug === parsed.data.slug)) {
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
  const newPackage: StoredPackage = {
    slug: parsed.data.slug,
    title: parsed.data.title,
    destination: parsed.data.destination,
    region: parsed.data.region,
    duration: parsed.data.duration,
    category: defaults.category,
    categorySlug: parsed.data.categorySlug,
    isStrangersCamp: parsed.data.isStrangersCamp,
    isFeatured: parsed.data.isFeatured,
    upcomingDeparture: parsed.data.upcomingDeparture || undefined,
    startingPrice,
    priceLabel: formatPriceLabel(startingPrice),
    status: parsed.data.status,
    summary: parsed.data.summary,
    groupType: defaults.groupType,
    overview: parsed.data.overview,
    itinerary: parsed.data.itinerary,
    gallery:
      parsed.data.galleryImages.length > 0
        ? parsed.data.galleryImages
        : [{ id: "g1", url: "", caption: `${parsed.data.destination} — Highlight` }],
    inclusions: parsed.data.inclusions,
    exclusions: parsed.data.exclusions,
    importantInfo: parsed.data.importantInfo,
    featuredImage: parsed.data.featuredImage,
    featuredImageAlt: parsed.data.featuredImageAlt,
    tripLeader: defaults.tripLeader,
    faqs: parsed.data.faqs.length > 0 ? parsed.data.faqs : defaults.faqs,
    publishDate: parsed.data.publishDate || undefined,
    seo: parsed.data.seo,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  store.packages = [newPackage, ...store.packages];
  appendActivity(store, `Created Package (${newPackage.status})`, newPackage.title, auth.user.name);
  await writeCmsStore(store);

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

  const store = await readCmsStore();
  const { action, slugs, status } = parsed.data;

  if (action === "delete") {
    store.packages = store.packages.filter((p) => !slugs.includes(p.slug));
    appendActivity(store, "Bulk Deleted Packages", `${slugs.length} package(s)`, auth.user.name);
  } else if (action === "setStatus" && status) {
    store.packages = store.packages.map((p) =>
      slugs.includes(p.slug)
        ? { ...p, status: status as CmsPackageStatus, updatedAt: new Date().toISOString().slice(0, 10) }
        : p,
    );
    appendActivity(store, `Bulk Status → ${status}`, `${slugs.length} package(s)`, auth.user.name);
  } else if (action === "toggleFeatured") {
    store.packages = store.packages.map((p) =>
      slugs.includes(p.slug) ? { ...p, isFeatured: !p.isFeatured } : p,
    );
    appendActivity(store, "Toggled Featured Package", slugs.join(", "), auth.user.name);
  } else if (action === "duplicate") {
    const source = store.packages.find((p) => p.slug === slugs[0]);
    if (!source) {
      return NextResponse.json({ error: "Source package not found" }, { status: 404 });
    }
    const copySlug = `${source.slug}-copy-${Date.now().toString().slice(-4)}`;
    const copy: StoredPackage = {
      ...source,
      slug: copySlug,
      title: `${source.title} (Copy)`,
      status: "Draft",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    store.packages = [copy, ...store.packages];
    appendActivity(store, "Duplicated Package", copy.title, auth.user.name);
  }

  await writeCmsStore(store);
  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath("/cms");
  revalidatePath("/cms/packages");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ packages: store.packages });
}
