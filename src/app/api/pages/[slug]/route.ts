import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { appendActivity, readCmsStore, writeCmsStore } from "@/lib/cmsStore";
import { formatZodErrors, pagePatchSchema, pageUpdateSchema } from "@/lib/cmsValidation";
import type { PageVersionSnapshot } from "@/types/cmsPage";

function revalidatePageRoutes(slug: string) {
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/cms");
  revalidatePath("/cms/pages");
  revalidatePath(`/cms/pages/${slug}/edit`);
  revalidatePath("/sitemap.xml");
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const store = await readCmsStore();
  const page = store.pages.find((p) => p.slug === slug);
  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }
  return NextResponse.json({ page });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = pageUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const index = store.pages.findIndex((p) => p.slug === slug);
  if (index === -1) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  const existing = store.pages[index];
  const nextVersionNumber =
    existing.versions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;

  const snapshot: PageVersionSnapshot = {
    id: `v-${slug}-${Date.now()}`,
    versionNumber: nextVersionNumber,
    savedAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    savedBy: auth.user.name,
    status: parsed.data.status,
    note:
      parsed.data.versionNote ||
      (parsed.data.status === "Published" ? "Published update" : "Saved draft"),
    headline: parsed.data.headline,
    bodySummary: parsed.data.bodySummary,
    homeContent: parsed.data.homeContent ?? existing.homeContent,
    aboutContent: parsed.data.aboutContent ?? existing.aboutContent,
    contactContent: parsed.data.contactContent ?? existing.contactContent,
    seo: parsed.data.seo,
  };

  const updated = {
    ...existing,
    headline: parsed.data.headline,
    bodySummary: parsed.data.bodySummary,
    status: parsed.data.status,
    homeContent: parsed.data.homeContent ?? existing.homeContent,
    aboutContent: parsed.data.aboutContent ?? existing.aboutContent,
    contactContent: parsed.data.contactContent ?? existing.contactContent,
    metaTitle: parsed.data.seo.metaTitle || existing.metaTitle,
    metaDescription: parsed.data.seo.metaDescription || existing.metaDescription,
    seo: parsed.data.seo,
    versions: [snapshot, ...existing.versions].slice(0, 20),
    lastUpdated: new Date().toISOString().slice(0, 10),
  };

  store.pages[index] = updated;
  appendActivity(
    store,
    `Updated Page v${nextVersionNumber} (${updated.status})`,
    updated.title,
    auth.user.name,
  );
  await writeCmsStore(store);
  revalidatePageRoutes(slug);

  return NextResponse.json({ page: updated });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = pagePatchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid page action", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const index = store.pages.findIndex((p) => p.slug === slug);
  if (index === -1) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  const existing = store.pages[index];
  const patchData = parsed.data;

  if (patchData.action === "setStatus") {
    const updated = {
      ...existing,
      status: patchData.status,
      lastUpdated: new Date().toISOString().slice(0, 10),
    };
    store.pages[index] = updated;
    appendActivity(store, `Page Status → ${updated.status}`, updated.title, auth.user.name);
    await writeCmsStore(store);
    revalidatePageRoutes(slug);
    return NextResponse.json({ page: updated });
  }

  // action === "restoreVersion"
  const targetVersion = existing.versions.find((v) => v.id === patchData.versionId);
  if (!targetVersion) {
    return NextResponse.json({ error: "Version snapshot not found" }, { status: 404 });
  }

  const nextVersionNumber =
    existing.versions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;

  const restoredSnapshot: PageVersionSnapshot = {
    ...targetVersion,
    id: `v-${slug}-${Date.now()}`,
    versionNumber: nextVersionNumber,
    savedAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    savedBy: auth.user.name,
    note: `Restored from v${targetVersion.versionNumber}`,
  };

  const updated = {
    ...existing,
    headline: targetVersion.headline,
    bodySummary: targetVersion.bodySummary,
    status: targetVersion.status,
    homeContent: targetVersion.homeContent ?? existing.homeContent,
    aboutContent: targetVersion.aboutContent ?? existing.aboutContent,
    contactContent: targetVersion.contactContent ?? existing.contactContent,
    metaTitle: targetVersion.seo.metaTitle || existing.metaTitle,
    metaDescription: targetVersion.seo.metaDescription || existing.metaDescription,
    seo: targetVersion.seo,
    versions: [restoredSnapshot, ...existing.versions].slice(0, 20),
    lastUpdated: new Date().toISOString().slice(0, 10),
  };

  store.pages[index] = updated;
  appendActivity(
    store,
    `Restored Page to v${targetVersion.versionNumber}`,
    updated.title,
    auth.user.name,
  );
  await writeCmsStore(store);
  revalidatePageRoutes(slug);

  return NextResponse.json({ page: updated });
}
