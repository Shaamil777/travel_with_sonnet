import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  appendActivity,
  parseMarkdownToSections,
  readCmsStore,
  writeCmsStore,
} from "@/lib/cmsStore";
import { blogInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const store = await readCmsStore();
  const post = store.blogPosts.find((p) => p.slug === slug);
  if (!post) {
    return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
  }
  return NextResponse.json({ post });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = blogInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const index = store.blogPosts.findIndex((p) => p.slug === slug);
  if (index === -1) {
    return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
  }

  if (
    parsed.data.slug !== slug &&
    store.blogPosts.some((p) => p.slug === parsed.data.slug)
  ) {
    return NextResponse.json(
      {
        error: "Slug already in use",
        fieldErrors: { slug: "Another blog post already uses this URL slug." },
      },
      { status: 409 },
    );
  }

  const existing = store.blogPosts[index];
  const updated = {
    ...existing,
    slug: parsed.data.slug,
    title: parsed.data.title,
    category: parsed.data.category,
    author: parsed.data.author,
    publishedDate: parsed.data.publishedDate,
    readTime: parsed.data.readTime,
    excerpt: parsed.data.excerpt,
    introduction: parsed.data.excerpt,
    featuredImage: parsed.data.featuredImage,
    featuredImageAlt: parsed.data.featuredImageAlt,
    featuredImageCaption: parsed.data.featuredImageAlt,
    content: parsed.data.content,
    sections: parseMarkdownToSections(parsed.data.content),
    practicalTips: parsed.data.practicalTips,
    tags: parsed.data.tags,
    relatedPackageSlugs: parsed.data.relatedPackageSlugs,
    status: parsed.data.status,
    seo: parsed.data.seo,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  store.blogPosts[index] = updated;
  appendActivity(store, `Updated Blog Post (${updated.status})`, updated.title, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath(`/blog/${updated.slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/blog");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ post: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { slug } = await context.params;
  const store = await readCmsStore();
  const target = store.blogPosts.find((p) => p.slug === slug);
  if (!target) {
    return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
  }

  store.blogPosts = store.blogPosts.filter((p) => p.slug !== slug);
  appendActivity(store, "Deleted Blog Post", target.title, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/blog");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ deleted: slug });
}
