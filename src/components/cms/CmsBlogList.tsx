"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BLOG_CATEGORIES } from "@/data/blog";
import type { StoredBlogPost } from "@/lib/cmsStore";

export function CmsBlogList({ initialPosts }: { initialPosts: StoredBlogPost[] }) {
  const router = useRouter();
  const [posts, setPosts] = useState<StoredBlogPost[]>(initialPosts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetch("/api/blog", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.posts)) {
          setPosts(data.posts);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (categoryFilter !== "all" && post.category !== categoryFilter) return false;
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (
        q &&
        !`${post.title} ${post.slug} ${post.category} ${post.author} ${(post.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, search, categoryFilter, statusFilter]);

  const hasActiveFilters = search.trim() !== "" || categoryFilter !== "all" || statusFilter !== "all";
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((p) => selectedSlugs.includes(p.slug));

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
  };

  const toggleSelect = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const visible = new Set(filtered.map((p) => p.slug));
      setSelectedSlugs((prev) => prev.filter((s) => !visible.has(s)));
    } else {
      const merged = new Set([...selectedSlugs, ...filtered.map((p) => p.slug)]);
      setSelectedSlugs(Array.from(merged));
    }
  };

  const runBulkPatch = async (
    payload: {
      action: "setStatus" | "delete" | "toggleStatus" | "duplicate";
      slugs: string[];
      status?: "Draft" | "Published";
    },
    successMessage?: string,
  ) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/blog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Failed to update blog posts.");
        return;
      }
      setPosts(data.posts);
      if (payload.action === "delete" || payload.slugs.length > 1) {
        setSelectedSlugs([]);
      }
      setNotice(
        successMessage ??
          (payload.action === "duplicate" && data.duplicated
            ? `Duplicated as Draft: "${data.duplicated.title}".`
            : "Blog posts updated."),
      );
      router.refresh();
    } catch {
      setNotice("Network error while updating blog posts.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const deleteSingle = async (post: StoredBlogPost) => {
    if (busyRef.current) return;
    if (!window.confirm(`Delete blog post "${post.title}"? This cannot be undone.`)) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/blog/${post.slug}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice(data.error ?? "Failed to delete blog post.");
        return;
      }
      setPosts((prev) => prev.filter((p) => p.slug !== post.slug));
      setSelectedSlugs((prev) => prev.filter((s) => s !== post.slug));
      setNotice(`Deleted "${post.title}".`);
      router.refresh();
    } catch {
      setNotice("Network error while deleting blog post.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      <div className="space-y-4 border border-black p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <input
            type="text"
            aria-label="Search blog posts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search blog title, author, slug, or tags..."
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="all">All Categories</option>
            {BLOG_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="all">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Showing <strong>{filtered.length}</strong> of {posts.length} posts ·{" "}
              <strong>{selectedSlugs.length}</strong> selected
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="border border-black px-2 py-0.5 underline"
              >
                Reset Filters
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch(
                  {
                    action: "setStatus",
                    slugs: selectedSlugs,
                    status: "Published",
                  },
                  `Published ${selectedSlugs.length} selected blog post(s).`,
                )
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Publish
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() =>
                void runBulkPatch(
                  { action: "setStatus", slugs: selectedSlugs, status: "Draft" },
                  `Unpublished ${selectedSlugs.length} selected blog post(s) to Draft.`,
                )
              }
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Unpublish
            </button>
            <button
              type="button"
              disabled={busy || selectedSlugs.length === 0}
              onClick={() => {
                if (window.confirm(`Delete ${selectedSlugs.length} selected blog post(s)?`)) {
                  void runBulkPatch(
                    { action: "delete", slugs: selectedSlugs },
                    `Deleted ${selectedSlugs.length} selected blog post(s).`,
                  );
                }
              }}
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Delete
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-black">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-black">
              <th className="p-3 font-bold">
                <input
                  type="checkbox"
                  aria-label="Select all visible blog posts"
                  checked={allFilteredSelected}
                  disabled={filtered.length === 0}
                  onChange={toggleSelectAll}
                />
              </th>
              <th className="p-3 font-bold">Thumb</th>
              <th className="p-3 font-bold">Title</th>
              <th className="p-3 font-bold">Category</th>
              <th className="p-3 font-bold">Author</th>
              <th className="p-3 font-bold">Publish Date</th>
              <th className="p-3 font-bold">Status</th>
              <th className="p-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-sm">
                  <p className="font-bold">No blog posts match your current filters.</p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-3 border border-black px-3 py-1 text-xs font-bold"
                    >
                      Clear Filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filtered.map((post) => (
                <tr key={post.slug} className="border-b border-black last:border-b-0">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${post.title}`}
                      checked={selectedSlugs.includes(post.slug)}
                      onChange={() => toggleSelect(post.slug)}
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex h-10 w-14 items-center justify-center overflow-hidden border border-black text-[10px]">
                      {post.featuredImage?.startsWith("/uploads/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.featuredImage}
                          alt={post.featuredImageAlt}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>[Img]</span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="font-bold">{post.title}</p>
                    <p className="text-xs">/{post.slug}</p>
                  </td>
                  <td className="p-3 text-xs">{post.category}</td>
                  <td className="p-3 text-xs">{post.author}</td>
                  <td className="p-3 text-xs">{post.publishedDate}</td>
                  <td className="p-3 text-xs">
                    <select
                      aria-label={`Status for ${post.title}`}
                      value={post.status}
                      disabled={busy}
                      onChange={(e) => {
                        const nextStatus = e.target.value as "Draft" | "Published";
                        void runBulkPatch(
                          { action: "setStatus", slugs: [post.slug], status: nextStatus },
                          `Updated "${post.title}" status to ${nextStatus}.`,
                        );
                      }}
                      className="border border-black bg-white px-2 py-1 text-xs text-black disabled:opacity-40"
                    >
                      <option value="Published">Published</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Link
                        href={`/cms/blog/${post.slug}/edit`}
                        className="border border-black px-2 py-1 font-bold"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runBulkPatch({ action: "duplicate", slugs: [post.slug] })
                        }
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Duplicate
                      </button>
                      {post.status === "Published" && (
                        <Link href={`/blog/${post.slug}`} className="border border-black px-2 py-1">
                          Live
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void deleteSingle(post)}
                        className="border border-black px-2 py-1 disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
