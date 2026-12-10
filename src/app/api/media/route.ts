import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { appendActivity, readCmsStore, writeCmsStore } from "@/lib/cmsStore";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from "@/lib/cmsValidation";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function GET() {
  const store = await readCmsStore();
  return NextResponse.json({ media: store.media });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Expected multipart/form-data upload" }, { status: 400 });
  }

  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "").trim();
  const usedIn = String(formData.get("usedIn") ?? "Media Library").trim() || "Media Library";

  const fieldErrors: Record<string, string> = {};
  if (!(file instanceof File) || file.size === 0) {
    fieldErrors.file = "Please choose an image file to upload.";
  } else {
    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
      )
    ) {
      fieldErrors.file = "Only JPEG, PNG, WebP, GIF, or AVIF images are allowed.";
    } else if (file.size > MAX_IMAGE_SIZE_BYTES) {
      fieldErrors.file = "Image must be 5 MB or smaller.";
    }
  }

  if (altText.length < 3) {
    fieldErrors.altText = "Alt text is mandatory (at least 3 characters) for SEO & accessibility.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json({ error: "Validation failed", fieldErrors }, { status: 400 });
  }

  const validFile = file as File;
  const originalName = path.basename(validFile.name);
  const ext = path.extname(originalName).toLowerCase() || ".jpg";
  const baseName = path
    .basename(originalName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "image";
  const safeFilename = `${baseName}-${Date.now()}${ext}`;

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const buffer = Buffer.from(await validFile.arrayBuffer());
  await fs.writeFile(path.join(UPLOAD_DIR, safeFilename), buffer);

  const store = await readCmsStore();
  const newItem = {
    id: `media-${Date.now()}`,
    filename: safeFilename,
    url: `/uploads/${safeFilename}`,
    altText,
    dimensions: "Uploaded Image",
    size: formatBytes(validFile.size),
    uploadedAt: new Date().toISOString().slice(0, 10),
    usedIn,
  };

  store.media = [newItem, ...store.media];
  appendActivity(store, "Uploaded Media", safeFilename, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/cms");
  revalidatePath("/cms/media");

  return NextResponse.json({ item: newItem, media: store.media }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const ids: string[] = Array.isArray(body?.ids)
    ? body.ids.filter((x: unknown): x is string => typeof x === "string" && x.length > 0)
    : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "Provide at least one media id to delete" }, { status: 400 });
  }

  const store = await readCmsStore();
  const idSet = new Set(ids);
  const targets = store.media.filter((m) => idSet.has(m.id));

  for (const target of targets) {
    if (target.url.startsWith("/uploads/")) {
      const filePath = path.join(process.cwd(), "public", target.url);
      await fs.unlink(filePath).catch(() => {});
    }
  }

  store.media = store.media.filter((m) => !idSet.has(m.id));
  appendActivity(store, "Bulk Deleted Media", `${targets.length} file(s)`, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/cms");
  revalidatePath("/cms/media");

  return NextResponse.json({ deletedCount: targets.length, media: store.media });
}
