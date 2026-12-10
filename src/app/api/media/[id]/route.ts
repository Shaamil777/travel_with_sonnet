import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { appendActivity, readCmsStore, writeCmsStore } from "@/lib/cmsStore";
import { formatZodErrors, mediaAltUpdateSchema } from "@/lib/cmsValidation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = mediaAltUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const index = store.media.findIndex((m) => m.id === id);
  if (index === -1) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  const updated = {
    ...store.media[index],
    altText: parsed.data.altText,
    usedIn: parsed.data.usedIn ?? store.media[index].usedIn,
  };
  store.media[index] = updated;
  appendActivity(store, "Updated Media Alt Text", updated.filename, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/cms/media");
  return NextResponse.json({ item: updated, media: store.media });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const store = await readCmsStore();
  const target = store.media.find((m) => m.id === id);
  if (!target) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  // Delete file on disk if it is a local upload under /uploads/
  if (target.url.startsWith("/uploads/")) {
    const filePath = path.join(process.cwd(), "public", target.url);
    await fs.unlink(filePath).catch(() => {});
  }

  store.media = store.media.filter((m) => m.id !== id);
  appendActivity(store, "Deleted Media", target.filename, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/cms");
  revalidatePath("/cms/media");
  return NextResponse.json({ deleted: id, media: store.media });
}
