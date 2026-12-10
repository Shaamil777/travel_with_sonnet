"use client";

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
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

type EditorTab = "details" | "content" | "seo" | "preview";

const EMPTY_SEO: SeoFormValues = {
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  canonicalUrl: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
};

function parsePreviewSections(markdown: string) {
  const blocks = markdown.split(/\n(?=##\s+)/);
  const sections: { id: string; heading: string; paragraphs: string[] }[] = [];
  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;
    let heading = "Article Overview";
    let bodyLines = lines;
    if (lines[0].startsWith("## ")) {
      heading = lines[0].replace(/^##\s+/, "").trim();
      bodyLines = lines.slice(1);
    }
    const id =
      heading
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `section-${sections.length + 1}`;
    sections.push({ id, heading, paragraphs: bodyLines });
  }
  return sections;
}

export function BlogEditorForm({ initial, availablePackages = [] }: BlogEditorFormProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EditorTab>("details");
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
  const [seo, setSeo] = useState<SeoFormValues>(initial?.seo ?? { ...EMPTY_SEO });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const lastSubmitRef = useRef(0);

  const resetFormFields = (source?: StoredBlogPost | null) => {
    setActiveTab("details");
    setTitle(source?.title ?? "");
    setSlug(source?.slug ?? "");
    setCategory(source?.category ?? BLOG_CATEGORIES[0]);
    setAuthor(source?.author ?? "Sonnet");
    setPublishDate(source?.publishedDate ?? new Date().toISOString().slice(0, 10));
    setReadTime(source?.readTime ?? "4 min read");
    setStatus(source?.status ?? "Draft");
    setFeaturedImage(source?.featuredImage ?? "");
    setFeaturedImageAlt(source?.featuredImageAlt ?? "");
    setExcerpt(source?.excerpt ?? "");
    setContent(source?.content ?? "");
    setPracticalTips((source?.practicalTips ?? []).join("\n"));
    setTags((source?.tags ?? []).join(", "));
    setRelatedPackageSlugs(source?.relatedPackageSlugs ?? []);
    setSeo(source?.seo ? { ...source.seo } : { ...EMPTY_SEO });
    setErrors({});
  };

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
    const now = Date.now();
    if (submittingRef.current || now - lastSubmitRef.current < 500) {
      return;
    }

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
      const fieldErrors = formatZodErrors(parsed.error);
      setErrors(fieldErrors);
      setNotice("Please fix the highlighted validation errors before saving.");
      return;
    }

    submittingRef.current = true;
    lastSubmitRef.current = now;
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
        resetFormFields(null);
      }
      router.refresh();
      if (!initial || data.post.slug !== initial.slug) {
        router.push(`/cms/blog/${data.post.slug}/edit`);
      }
    } catch {
      setNotice("Network error while saving blog post.");
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!initial || submittingRef.current) return;
    submittingRef.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/blog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", slugs: [initial.slug] }),
      });
      const data = await res.json();
      if (!res.ok || !data.duplicated) {
        setNotice(data.error ?? "Failed to duplicate blog post.");
        return;
      }
      router.refresh();
      router.push(`/cms/blog/${data.duplicated.slug}/edit`);
    } catch {
      setNotice("Network error while duplicating blog post.");
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initial || submittingRef.current) return;
    if (!window.confirm(`Delete blog post "${initial.title}"? This cannot be undone.`)) return;
    submittingRef.current = true;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/blog/${initial.slug}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice(data.error ?? "Failed to delete blog post.");
        return;
      }
      router.refresh();
      router.push("/cms/blog");
    } catch {
      setNotice("Network error while deleting blog post.");
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    resetFormFields(initial ?? null);
    setNotice(initial ? "Reverted unsaved changes to last saved version." : "Cleared form fields.");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void savePost("Published");
  };

  const errorEntries = Object.entries(errors);
  const hasDetailsErrors = errorEntries.some(([k]) =>
    ["title", "slug", "category", "author", "publishedDate", "readTime", "featuredImage", "featuredImageAlt"].includes(
      k,
    ),
  );
  const hasContentErrors = errorEntries.some(([k]) =>
    ["excerpt", "content", "practicalTips"].includes(k),
  );
  const hasSeoErrors = errorEntries.some(([k]) => k.startsWith("seo"));

  const previewSections = useMemo(() => parsePreviewSections(content), [content]);
  const previewTips = useMemo(
    () =>
      practicalTips
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
    [practicalTips],
  );
  const previewTags = useMemo(
    () =>
      tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [tags],
  );
  const selectedRelatedPackages = useMemo(
    () => availablePackages.filter((p) => relatedPackageSlugs.includes(p.slug)),
    [availablePackages, relatedPackageSlugs],
  );

  return (
    <form onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-4 text-sm">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {errorEntries.length > 0 && (
        <div
          data-testid="validation-errors"
          aria-label="Validation errors"
          className="border border-black p-4 text-xs"
        >
          <p className="font-bold uppercase">Validation Errors ({errorEntries.length})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errorEntries.map(([field, msg]) => (
              <li key={field}>
                <strong>{field}:</strong> {msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 4-Tab Navigation */}
      <div role="tablist" aria-label="Blog editor tabs" className="flex flex-wrap gap-2 border-b border-black pb-3 text-xs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "details"}
          onClick={() => setActiveTab("details")}
          className={`border border-black px-4 py-2 ${activeTab === "details" ? "font-bold underline" : ""}`}
        >
          1. Details &amp; Media{hasDetailsErrors ? " (!)" : ""}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "content"}
          onClick={() => setActiveTab("content")}
          className={`border border-black px-4 py-2 ${activeTab === "content" ? "font-bold underline" : ""}`}
        >
          2. Content &amp; Links{hasContentErrors ? " (!)" : ""}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "seo"}
          onClick={() => setActiveTab("seo")}
          className={`border border-black px-4 py-2 ${activeTab === "seo" ? "font-bold underline" : ""}`}
        >
          3. SEO &amp; Social{hasSeoErrors ? " (!)" : ""}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "preview"}
          onClick={() => setActiveTab("preview")}
          className={`border border-black px-4 py-2 ${activeTab === "preview" ? "font-bold underline" : ""}`}
        >
          4. Live Preview
        </button>
      </div>

      {/* Tab 1: Details & Media */}
      {activeTab === "details" && (
        <fieldset className="space-y-4 border border-black p-5">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider">
            1. Article Details &amp; Featured Media
          </legend>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="blog-title" className="mb-1 block text-xs font-bold uppercase">
                Article Title *
              </label>
              <input
                id="blog-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., Best Time to Visit Meghalaya"
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
              {errors.title && <p className="mt-1 text-xs font-bold">Error: {errors.title}</p>}
            </div>
            <div>
              <label htmlFor="blog-slug" className="mb-1 block text-xs font-bold uppercase">
                URL Slug *
              </label>
              <input
                id="blog-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="best-time-to-visit-meghalaya"
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
              {errors.slug && <p className="mt-1 text-xs font-bold">Error: {errors.slug}</p>}
            </div>
            <div>
              <label htmlFor="blog-category" className="mb-1 block text-xs font-bold uppercase">
                Category
              </label>
              <select
                id="blog-category"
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
              <label htmlFor="blog-author" className="mb-1 block text-xs font-bold uppercase">
                Author *
              </label>
              <input
                id="blog-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
              {errors.author && <p className="mt-1 text-xs font-bold">Error: {errors.author}</p>}
            </div>
            <div>
              <label htmlFor="blog-publish-date" className="mb-1 block text-xs font-bold uppercase">
                Publish Date *
              </label>
              <input
                id="blog-publish-date"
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
              <label htmlFor="blog-read-time" className="mb-1 block text-xs font-bold uppercase">
                Read Time
              </label>
              <input
                id="blog-read-time"
                type="text"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                placeholder="5 min read"
                className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
              />
            </div>
            <div>
              <label htmlFor="blog-featured-image" className="mb-1 block text-xs font-bold uppercase">
                Featured Image URL
              </label>
              <input
                id="blog-featured-image"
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
              <label htmlFor="blog-featured-alt" className="mb-1 block text-xs font-bold uppercase">
                Featured Image Alt Text * (Mandatory)
              </label>
              <input
                id="blog-featured-alt"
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
          </div>

          <div className="border border-black p-4 text-xs">
            <label htmlFor="blog-image-upload" className="block font-bold uppercase">
              Upload Featured Image to /public/uploads/ (max 5 MB)
            </label>
            <input
              id="blog-image-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              disabled={uploadingImage}
              onChange={(e) => void handleImageUpload(e)}
              className="mt-2 block text-xs"
            />
            {uploadingImage && <p className="mt-1">Uploading image...</p>}
            {featuredImage && featuredImage.startsWith("/uploads/") && (
              <div className="mt-3 border border-black p-2">
                <p className="mb-1 font-bold">Uploaded Image Preview:</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featuredImage}
                  alt={featuredImageAlt || "Featured preview"}
                  className="max-h-40 border border-black object-cover"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="blog-tags" className="mb-1 block text-xs font-bold uppercase">
              Tags (comma-separated)
            </label>
            <input
              id="blog-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="meghalaya, northeast india, monsoon travel"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </fieldset>
      )}

      {/* Tab 2: Article Content & Related Links */}
      {activeTab === "content" && (
        <fieldset className="space-y-4 border border-black p-5">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider">
            2. Content, Practical Tips &amp; Related Packages
          </legend>

          <div>
            <label htmlFor="blog-excerpt" className="mb-1 block text-xs font-bold uppercase">
              Excerpt * ({excerpt.length}/300 max)
            </label>
            <textarea
              id="blog-excerpt"
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Short 1-2 sentence summary shown on blog cards and article intro..."
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.excerpt && <p className="mt-1 text-xs font-bold">Error: {errors.excerpt}</p>}
          </div>

          <div>
            <label htmlFor="blog-content" className="mb-1 block text-xs font-bold uppercase">
              Main Article Body * (Use ## Heading for Table of Contents sections ·{" "}
              {previewSections.length} section{previewSections.length === 1 ? "" : "s"} detected)
            </label>
            <textarea
              id="blog-content"
              rows={12}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={"## Best Months to Visit\nWrite your detailed guide paragraphs here...\n\n## Packing Checklist\nAdd another section..."}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.content && <p className="mt-1 text-xs font-bold">Error: {errors.content}</p>}
          </div>

          <div>
            <label htmlFor="blog-tips" className="mb-1 block text-xs font-bold uppercase">
              Practical Travel Tips (one per line)
            </label>
            <textarea
              id="blog-tips"
              rows={4}
              value={practicalTips}
              onChange={(e) => setPracticalTips(e.target.value)}
              placeholder={"Carry waterproof rain gear.\nBook homestays at least 3 weeks in advance."}
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>

          {availablePackages.length > 0 && (
            <div className="border-t border-black pt-4">
              <p className="mb-2 text-xs font-bold uppercase">
                Related Packages ({relatedPackageSlugs.length} selected)
              </p>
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
      )}

      {/* Tab 3: SEO & Social */}
      {activeTab === "seo" && <SeoFieldsSection values={seo} onChange={setSeo} errors={errors} />}

      {/* Tab 4: Live Preview */}
      {activeTab === "preview" && (
        <div className="space-y-6 border border-black p-6">
          <div className="border-b border-black pb-4">
            <p className="text-xs uppercase tracking-wider">Live Wireframe Preview</p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              <span className="border border-black px-2 py-0.5">{category}</span>
              <span>By {author || "Author"}</span>
              <span>Published: {publishDate || "YYYY-MM-DD"}</span>
              <span>{readTime || "4 min read"}</span>
              <span>Status: {status}</span>
            </div>
            <h2 className="mt-3 text-3xl font-bold">{title || "[Untitled Blog Post]"}</h2>
            <p className="mt-2 text-sm leading-relaxed">{excerpt || "[Excerpt preview]"}</p>
          </div>

          <div className="border border-black p-4">
            <div className="flex h-48 items-center justify-center overflow-hidden border border-black text-xs">
              {featuredImage?.startsWith("/uploads/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={featuredImage}
                  alt={featuredImageAlt}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>[Featured Image: {featuredImageAlt || "No alt text yet"}]</span>
              )}
            </div>
            <p className="mt-2 text-xs">Alt / Caption: {featuredImageAlt || "—"}</p>
          </div>

          {previewSections.length > 0 && (
            <div className="border border-black p-4">
              <p className="mb-2 text-xs font-bold uppercase">Table of Contents</p>
              <ol className="list-decimal space-y-1 pl-5 text-xs">
                {previewSections.map((sec) => (
                  <li key={sec.id}>{sec.heading}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="space-y-4">
            {previewSections.length === 0 ? (
              <p className="text-xs">[Article body sections will appear here]</p>
            ) : (
              previewSections.map((sec) => (
                <div key={sec.id} className="space-y-2 border-b border-black pb-4 last:border-b-0">
                  <h3 className="text-lg font-bold">{sec.heading}</h3>
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-sm leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>
              ))
            )}
          </div>

          {previewTips.length > 0 && (
            <div className="border border-black p-4">
              <p className="mb-2 text-xs font-bold uppercase">Practical Travel Tips</p>
              <ul className="list-disc space-y-1 pl-5 text-xs">
                {previewTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-4 border-t border-black pt-4 md:grid-cols-2 text-xs">
            <div className="border border-black p-3">
              <p className="font-bold uppercase">Tags ({previewTags.length})</p>
              <p className="mt-1">{previewTags.length > 0 ? previewTags.join(", ") : "None"}</p>
            </div>
            <div className="border border-black p-3">
              <p className="font-bold uppercase">
                Related Packages ({selectedRelatedPackages.length})
              </p>
              <p className="mt-1">
                {selectedRelatedPackages.length > 0
                  ? selectedRelatedPackages.map((p) => p.title).join(", ")
                  : "None"}
              </p>
            </div>
          </div>

          <div className="border border-black p-4 text-xs">
            <p className="font-bold uppercase">Search Engine Preview</p>
            <p className="mt-2 font-bold">
              {seo.metaTitle || (title ? `${title} | ${SITE_DATA.brandName} Blog` : "Page Title")}
            </p>
            <p className="mt-0.5 underline">
              {seo.canonicalUrl || `https://${SITE_DATA.domain}/blog/${slug || "your-slug"}`}
            </p>
            <p className="mt-1">{seo.metaDescription || excerpt || "Meta description preview..."}</p>
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span>
            Status: <strong>{status}</strong>
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={handleDiscard}
            className="border border-black px-3 py-1 disabled:opacity-40"
          >
            Discard Changes
          </button>
          {initial && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDuplicate()}
                className="border border-black px-3 py-1 disabled:opacity-40"
              >
                Duplicate
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="border border-black px-3 py-1 disabled:opacity-40"
              >
                Delete Post
              </button>
            </>
          )}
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
