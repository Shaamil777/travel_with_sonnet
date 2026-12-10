import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { appendActivity, readCmsStore, writeCmsStore } from "@/lib/cmsStore";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = bannerInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const index = store.banners.findIndex((b) => b.id === id);
  if (index === -1) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }

  const updated = { id, ...parsed.data };
  store.banners[index] = updated;
  appendActivity(store, "Updated Hero Banner", updated.headline, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banner: updated, banners: store.banners });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const store = await readCmsStore();
  const target = store.banners.find((b) => b.id === id);
  if (!target) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }

  store.banners = store.banners.filter((b) => b.id !== id);
  appendActivity(store, "Deleted Hero Banner", target.headline, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ deleted: id, banners: store.banners });
}
