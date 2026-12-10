"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BLOG_CATEGORIES } from "@/data/blog";
import { SITE_DATA } from "@/data/site";
import type { StoredBlogPost } from "@/lib/cmsStore";
import { blogInputSchema, formatZodErrors, slugify } from "@/lib/cmsValidation";
import { SeoFieldsSection, type SeoFormValues } from "@/components/cms/SeoFieldsSection";

interface BlogEditorFormProps {
  initial?: StoredBlogPost | null;
  availablePackages?: { slug: string; title: string }[];
}

export function BlogEditorForm({ initial, availablePackages = [] }: BlogEditorFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [category, setCategory] = useState<string>(initial?.category ?? BLOG_CATEGORIES[0]);
  const [author, setAuthor] = useState(initial?.author ?? "Sonnet");
  const [publishDate, setPublishDate] = useState(
    initial?.publishedDate ?? new Date().toISOString().slice(0, 10),
  );
  const [readTime, setReadTime] = useState(initial?.readTime ?? "4 min read");
  const [status, setStatus] = useState<"Draft" | "Published">(initial?.status ?? "Draft");
  const [featuredImage, setFeaturedImage] = useState(initial?.featuredImage ?? "");
  const [featuredImageAlt, setFeaturedImageAlt] = useState(initial?.featuredImageAlt ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [practicalTips, setPracticalTips] = useState((initial?.practicalTips ?? []).join("\n"));
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [relatedPackageSlugs, setRelatedPackageSlugs] = useState<string[]>(
    initial?.relatedPackageSlugs ?? [],
  );
  const [seo, setSeo] = useState<SeoFormValues>(
    initial?.seo ?? {
      metaTitle: "",
      metaDescription: "",
      metaKeywords: "",
      canonicalUrl: "",
      ogTitle: "",
      ogDescription: "",
      ogImage: "",
    },
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!initial) {
      const nextSlug = slugify(val);
      setSlug(nextSlug);
      setSeo((prev) => ({
        ...prev,
        metaTitle: prev.metaTitle || (val ? `${val} | ${SITE_DATA.brandName} Blog` : ""),
        canonicalUrl: nextSlug ? `https://${SITE_DATA.domain}/blog/${nextSlug}` : "",
      }));
    }
  };

  const toggleRelatedPkg = (pkgSlug: string) => {
    setRelatedPackageSlugs((prev) =>
      prev.includes(pkgSlug) ? prev.filter((s) => s !== pkgSlug) : [...prev, pkgSlug],
    );
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const alt = featuredImageAlt.trim() || `${title || "Blog article"} featured photograph`;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", alt);
    formData.append("usedIn", `Blog: ${title || slug || "New Post"}`);

    setUploadingImage(true);
    setNotice(null);
    try {
      const res = await fetch("/api/media", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setErrors((prev) => ({ ...prev, ...(data.fieldErrors ?? {}) }));
        setNotice(data.error ?? "Image upload failed.");
        return;
      }
      setFeaturedImage(data.item.url);
      if (!featuredImageAlt.trim()) setFeaturedImageAlt(alt);
      setNotice(`Uploaded featured image: ${data.item.filename}`);
    } catch {
      setNotice("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const savePost = async (nextStatus: "Draft" | "Published") => {
    setErrors({});
    setNotice(null);

    const payload = {
      title,
      slug,
      category,
      author,
      publishedDate: publishDate,
      readTime,
      status: nextStatus,
      featuredImage,
      featuredImageAlt,
      excerpt,
      content,
      practicalTips: practicalTips
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
      tags: tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      relatedPackageSlugs,
      seo,
    };

    const parsed = blogInputSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(formatZodErrors(parsed.error));
      setNotice("Please fix the highlighted validation errors before saving.");
      return;
    }

    setSaving(true);
    try {
      const endpoint = initial ? `/api/blog/${initial.slug}` : "/api/blog";
      const method = initial ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setNotice(data.error ?? "Failed to save blog post.");
        return;
      }
      setStatus(nextStatus);
      setNotice(`Saved blog post "${data.post.title}" as ${data.post.status}.`);
      if (!initial) {
        setTitle("");
        setSlug("");
        setExcerpt("");
        setContent("");
        setPracticalTips("");
        setTags("");
        setFeaturedImage("");
        setFeaturedImageAlt("");
        setRelatedPackageSlugs([]);
        setErrors({});
      }
      router.refresh();
      if (!initial || data.post.slug !== initial.slug) {
        router.push(`/cms/blog/${data.post.slug}/edit`);
      }
    } catch {
      setNotice("Network error while saving blog post.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void savePost("Published");
  };

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-4 text-sm">
          <strong>Status:</strong> {notice}
        </div>
      )}

      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          1. Article Details
        </legend>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Article Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., Best Time to Visit Meghalaya"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.title && <p className="mt-1 text-xs font-bold">Error: {errors.title}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">URL Slug *</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="best-time-to-visit-meghalaya"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.slug && <p className="mt-1 text-xs font-bold">Error: {errors.slug}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            >
              {BLOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Author *</label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.author && <p className="mt-1 text-xs font-bold">Error: {errors.author}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Featured Image URL</label>
            <input
              type="text"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              placeholder="/uploads/blog-cover.jpg"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.featuredImage && (
              <p className="mt-1 text-xs font-bold">Error: {errors.featuredImage}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">
              Featured Image Alt Text * (Mandatory)
            </label>
            <input
              type="text"
              value={featuredImageAlt}
              onChange={(e) => setFeaturedImageAlt(e.target.value)}
              placeholder="Descriptive alt text for featured image"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.featuredImageAlt && (
              <p className="mt-1 text-xs font-bold">Error: {errors.featuredImageAlt}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Publish Date *</label>
            <input
              type="date"
              value={publishDate}
              onChange={(e) => setPublishDate(e.target.value)}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.publishedDate && (
              <p className="mt-1 text-xs font-bold">Error: {errors.publishedDate}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Read Time</label>
            <input
              type="text"
              value={readTime}
              onChange={(e) => setReadTime(e.target.value)}
              placeholder="5 min read"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>

        <div className="border border-black p-4 text-xs">
          <label className="block font-bold uppercase">
            Upload Featured Image to /public/uploads/ (max 5 MB)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            disabled={uploadingImage}
            onChange={(e) => void handleImageUpload(e)}
            className="mt-2 block text-xs"
          />
          {uploadingImage && <p className="mt-1">Uploading image...</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Tags (comma-separated)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4 border border-black p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-wider">
          2. Content &amp; Practical Tips
        </legend>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Excerpt * ({excerpt.length}/300 max)
          </label>
          <textarea
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {errors.excerpt && <p className="mt-1 text-xs font-bold">Error: {errors.excerpt}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Main Article Body * (Use ## Heading for Table of Contents sections)
          </label>
          <textarea
            rows={10}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {errors.content && <p className="mt-1 text-xs font-bold">Error: {errors.content}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Practical Travel Tips (one per line)
          </label>
          <textarea
            rows={4}
            value={practicalTips}
            onChange={(e) => setPracticalTips(e.target.value)}
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        {availablePackages.length > 0 && (
          <div className="border-t border-black pt-4">
            <p className="mb-2 text-xs font-bold uppercase">Related Packages</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {availablePackages.map((pkg) => (
                <label key={pkg.slug} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={relatedPackageSlugs.includes(pkg.slug)}
                    onChange={() => toggleRelatedPkg(pkg.slug)}
                  />
                  <span>{pkg.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </fieldset>

      <SeoFieldsSection values={seo} onChange={setSeo} errors={errors} />

      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-5">
        <div className="text-xs">
          Status: <strong>{status}</strong>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/cms/blog" className="border border-black px-4 py-2">
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => void savePost("Draft")}
            className="border border-black px-4 py-2 disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="border border-black px-5 py-2 font-bold disabled:opacity-40"
          >
            {saving ? "Publishing..." : "Publish Article"}
          </button>
        </div>
      </div>
    </form>
  );
}
