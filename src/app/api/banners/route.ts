import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listCmsBanners, mapDbBannerToItem } from "@/lib/cmsDb";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export async function GET() {
  try {
    const banners = await listCmsBanners();
    return NextResponse.json({ banners });
  } catch (error) {
    console.error("Failed to fetch CMS banners:", error);
    return NextResponse.json({ error: "Failed to load banners" }, { status: 500 });
  }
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

  const maxSort = await prisma.cmsBanner.aggregate({
    _max: { sortOrder: true },
  });
  const nextSortOrder = (maxSort._max.sortOrder ?? -1) + 1;

  const created = await prisma.cmsBanner.create({
    data: {
      id: `banner-${Date.now()}`,
      ...parsed.data,
      sortOrder: nextSortOrder,
    },
  });

  const banners = await listCmsBanners();

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banner: mapDbBannerToItem(created), banners }, { status: 201 });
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

  const existing = await prisma.cmsBanner.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });

  const existingIds = new Set(existing.map((b) => b.id));
  const reorderedIds = parsed.data.orderedIds.filter((id) => existingIds.has(id));
  for (const row of existing) {
    if (!reorderedIds.includes(row.id)) {
      reorderedIds.push(row.id);
    }
  }

  await prisma.$transaction(
    reorderedIds.map((id, index) =>
      prisma.cmsBanner.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );

  const banners = await listCmsBanners();

  revalidatePath("/");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banners });
}
