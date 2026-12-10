import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { appendActivity, readCmsStore, writeCmsStore } from "@/lib/cmsStore";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export async function GET() {
  const store = await readCmsStore();
  return NextResponse.json({ banners: store.banners });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = bannerInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const newBanner = {
    id: `banner-${Date.now()}`,
    ...parsed.data,
  };

  store.banners = [...store.banners, newBanner];
  appendActivity(store, "Added Hero Banner", newBanner.headline, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banner: newBanner, banners: store.banners }, { status: 201 });
}

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reorder payload" }, { status: 400 });
  }

  const store = await readCmsStore();
  const map = new Map(store.banners.map((b) => [b.id, b]));
  const reordered = parsed.data.orderedIds
    .map((id) => map.get(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  for (const b of store.banners) {
    if (!reordered.some((r) => r.id === b.id)) {
      reordered.push(b);
    }
  }

  store.banners = reordered;
  appendActivity(store, "Reordered Hero Banners", `${reordered.length} banner(s)`, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banners: store.banners });
}
