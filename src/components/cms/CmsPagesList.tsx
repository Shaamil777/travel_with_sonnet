"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StoredPage } from "@/lib/cmsStore";

export function CmsPagesList({ initialPages }: { initialPages: StoredPage[] }) {
  const router = useRouter();
  const [pages, setPages] = useState<StoredPage[]>(initialPages);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Published" | "Draft">("All");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const busyRef = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/pages", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.pages)) {
          setPages(data.pages);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (
        q &&
        !`${p.title} ${p.liveHref} ${p.headline} ${p.editableScope}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pages, search, statusFilter]);

  const toggleStatus = async (page: StoredPage) => {
    if (busyRef.current) return;
    busyRef.current = true;
    const nextStatus = page.status === "Published" ? "Draft" : "Published";
    setBusySlug(page.slug);
    setNotice(null);
    try {
      const res = await fetch(`/api/pages/${page.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setStatus", status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Failed to update page status.");
        return;
      }
      setPages((prev) => prev.map((p) => (p.slug === page.slug ? data.page : p)));
      setNotice(`"${page.title}" status changed to ${nextStatus}.`);
      router.refresh();
    } catch {
      setNotice("Network error while updating status.");
    } finally {
      busyRef.current = false;
      setBusySlug(null);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search page title, route, or editable sections..."
          className="w-full max-w-md border border-black bg-white px-3 py-2 text-sm text-black"
        />

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(["All", "Published", "Draft"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`border border-black px-3 py-1.5 ${
                statusFilter === st ? "font-bold underline" : ""
              }`}
            >
              {st}
            </button>
          ))}
          <span className="ml-2">
            Showing <strong>{filtered.length}</strong> of {pages.length}
          </span>
        </div>
      </div>

      {/* Page Cards */}
      {filtered.length === 0 ? (
        <div className="border border-black p-8 text-center text-sm">
          <p className="font-bold">No pages match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("All");
            }}
            className="mt-3 border border-black px-4 py-1.5 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {filtered.map((page) => {
            const latestVersion = page.versions[0]?.versionNumber ?? 1;
            const isBusy = busySlug === page.slug;
            return (
              <article
                key={page.slug}
                className="flex flex-col justify-between border border-black p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="border border-black px-2 py-0.5 font-bold">{page.status}</span>
                    <span>
                      v{latestVersion} · Updated: {page.lastUpdated}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-bold">{page.title}</h2>
                  <p className="mt-1 text-xs">
                    Route: <code>{page.liveHref}</code>
                  </p>
                  <p className="mt-2 text-xs">
                    <strong>Current Headline:</strong> {page.headline}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed">{page.editableScope}</p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-t border-black pt-4 text-xs">
                  <Link
                    href={`/cms/pages/${page.slug}/edit`}
                    className="border border-black px-3 py-1.5 font-bold"
                  >
                    Edit Page
                  </Link>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void toggleStatus(page)}
                    className="border border-black px-3 py-1.5 disabled:opacity-40"
                  >
                    {isBusy
                      ? "Updating..."
                      : page.status === "Published"
                        ? "Set Draft"
                        : "Publish"}
                  </button>
                  <Link
                    href={`/cms/pages/${page.slug}/edit?tab=history`}
                    className="border border-black px-3 py-1.5"
                  >
                    History ({page.versions.length})
                  </Link>
                  <Link href={page.liveHref} className="border border-black px-3 py-1.5">
                    View Live →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
