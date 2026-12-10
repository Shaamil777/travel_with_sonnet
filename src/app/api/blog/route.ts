import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  appendActivity,
  parseMarkdownToSections,
  readCmsStore,
  writeCmsStore,
  type StoredBlogPost,
} from "@/lib/cmsStore";
import { blogInputSchema, formatZodErrors } from "@/lib/cmsValidation";

export async function GET() {
  const store = await readCmsStore();
  return NextResponse.json({ posts: store.blogPosts });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = blogInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  if (store.blogPosts.some((p) => p.slug === parsed.data.slug)) {
    return NextResponse.json(
      {
        error: "A blog post with this slug already exists",
        fieldErrors: { slug: "This URL slug is already in use. Choose a unique slug." },
      },
      { status: 409 },
    );
  }

  const sections = parseMarkdownToSections(parsed.data.content);
  const newPost: StoredBlogPost = {
    slug: parsed.data.slug,
    title: parsed.data.title,
    category: parsed.data.category,
    author: parsed.data.author,
    publishedDate: parsed.data.publishedDate,
    readTime: parsed.data.readTime,
    excerpt: parsed.data.excerpt,
    introduction: parsed.data.excerpt,
    featuredImageCaption: parsed.data.featuredImageAlt,
    sections,
    supportingPhotos: [parsed.data.featuredImageAlt],
    practicalTips: parsed.data.practicalTips,
    relatedPackageSlugs: parsed.data.relatedPackageSlugs,
    status: parsed.data.status,
    featuredImage: parsed.data.featuredImage,
    featuredImageAlt: parsed.data.featuredImageAlt,
    content: parsed.data.content,
    tags: parsed.data.tags,
    seo: parsed.data.seo,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  store.blogPosts = [newPost, ...store.blogPosts];
  appendActivity(store, `Created Blog Post (${newPost.status})`, newPost.title, auth.user.name);
  await writeCmsStore(store);

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${newPost.slug}`);
  revalidatePath("/cms");
  revalidatePath("/cms/blog");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ post: newPost }, { status: 201 });
}

const blogBulkSchema = z.object({
  action: z.enum(["setStatus", "delete", "toggleStatus", "duplicate"]),
  slugs: z.array(z.string().min(1)).min(1),
  status: z.enum(["Draft", "Published"]).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = blogBulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid bulk action", fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const store = await readCmsStore();
  const { action, slugs, status } = parsed.data;
  let duplicatedPost: StoredBlogPost | undefined;

  if (action === "delete") {
    store.blogPosts = store.blogPosts.filter((p) => !slugs.includes(p.slug));
    appendActivity(store, "Bulk Deleted Blog Posts", `${slugs.length} post(s)`, auth.user.name);
  } else if (action === "setStatus" && status) {
    store.blogPosts = store.blogPosts.map((p) =>
      slugs.includes(p.slug)
        ? { ...p, status, updatedAt: new Date().toISOString().slice(0, 10) }
        : p,
    );
    appendActivity(store, `Bulk Blog Status → ${status}`, `${slugs.length} post(s)`, auth.user.name);
  } else if (action === "toggleStatus") {
    store.blogPosts = store.blogPosts.map((p) =>
      slugs.includes(p.slug)
        ? {
            ...p,
            status: p.status === "Published" ? "Draft" : "Published",
            updatedAt: new Date().toISOString().slice(0, 10),
          }
        : p,
    );
    appendActivity(store, "Toggled Blog Post Status", slugs.join(", "), auth.user.name);
  } else if (action === "duplicate") {
    const source = store.blogPosts.find((p) => p.slug === slugs[0]);
    if (!source) {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }
    let copySlug = `${source.slug}-copy`;
    let counter = 2;
    while (store.blogPosts.some((p) => p.slug === copySlug)) {
      copySlug = `${source.slug}-copy-${counter}`;
      counter += 1;
    }
    duplicatedPost = {
      ...source,
      slug: copySlug,
      title: `${source.title} (Copy)`,
      status: "Draft",
      seo: {
        ...source.seo,
        canonicalUrl: source.seo.canonicalUrl
          ? source.seo.canonicalUrl.replace(source.slug, copySlug)
          : "",
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    store.blogPosts = [duplicatedPost, ...store.blogPosts];
    appendActivity(store, "Duplicated Blog Post (Draft)", duplicatedPost.title, auth.user.name);
  }

  await writeCmsStore(store);
  revalidatePath("/");
  revalidatePath("/blog");
  for (const s of slugs) {
    revalidatePath(`/blog/${s}`);
  }
  if (duplicatedPost) {
    revalidatePath(`/blog/${duplicatedPost.slug}`);
  }
  revalidatePath("/cms");
  revalidatePath("/cms/blog");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ posts: store.blogPosts, duplicated: duplicatedPost });
}
