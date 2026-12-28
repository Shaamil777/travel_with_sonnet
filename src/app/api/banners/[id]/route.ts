import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCmsBannerById, listCmsBanners, mapDbBannerToItem } from "@/lib/cmsDb";
import { bannerInputSchema, formatZodErrors } from "@/lib/cmsValidation";

const bannerPatchSchema = bannerInputSchema.partial();

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const banner = await getCmsBannerById(id);
  if (!banner) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }
  return NextResponse.json({ banner });
}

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

  const existing = await prisma.cmsBanner.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }

  const updated = await prisma.cmsBanner.update({
    where: { id },
    data: parsed.data,
  });
  const banners = await listCmsBanners();

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banner: mapDbBannerToItem(updated), banners });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = bannerPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const existing = await prisma.cmsBanner.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }

  const updated = await prisma.cmsBanner.update({
    where: { id },
    data: parsed.data,
  });
  const banners = await listCmsBanners();

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ banner: mapDbBannerToItem(updated), banners });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const target = await prisma.cmsBanner.findUnique({ where: { id }, select: { id: true } });
  if (!target) {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }

  await prisma.cmsBanner.delete({ where: { id } });
  const banners = await listCmsBanners();

  revalidatePath("/");
  revalidatePath("/cms");
  revalidatePath("/cms/banners");

  return NextResponse.json({ deleted: id, banners });
}
