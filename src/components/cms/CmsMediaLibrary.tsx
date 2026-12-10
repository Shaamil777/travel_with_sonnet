"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CmsMediaItem } from "@/data/cms";
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/cmsValidation";

export function CmsMediaLibrary({ initialMedia }: { initialMedia: CmsMediaItem[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const busyRef = useRef(false);
  const lastSubmitRef = useRef(0);

  const [items, setItems] = useState<CmsMediaItem[]>(initialMedia);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "uploaded" | "seeded">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [newAltText, setNewAltText] = useState("");
  const [newUsedIn, setNewUsedIn] = useState("Media Library");
  const [draftAlts, setDraftAlts] = useState<Record<string, string>>({});
  const [draftUsedIn, setDraftUsedIn] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/media", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.media)) {
          setItems(data.media);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateSelectedFile = (file: File | null) => {
    setSelectedFile(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const isUploaded = item.url.startsWith("/uploads/");
      if (sourceFilter === "uploaded" && !isUploaded) return false;
      if (sourceFilter === "seeded" && isUploaded) return false;
      if (
        q &&
        !`${item.filename} ${item.altText} ${item.usedIn} ${item.url}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, sourceFilter]);

  const hasFilters = search.trim() !== "" || sourceFilter !== "all";
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.includes(item.id));

  const resetFilters = () => {
    setSearch("");
    setSourceFilter("all");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const visible = new Set(filtered.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filtered.map((i) => i.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (busyRef.current || now - lastSubmitRef.current < 500) return;

    setErrors({});
    setNotice(null);

    const nextErrors: Record<string, string> = {};
    if (!selectedFile) {
      nextErrors.file = "Please select an image file to upload.";
    } else {
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          selectedFile.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
        )
      ) {
        nextErrors.file = "Only JPEG, PNG, WebP, GIF, or AVIF images are allowed.";
      } else if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
        nextErrors.file = "File must be 5 MB or smaller.";
      }
    }

    if (newAltText.trim().length < 3) {
      nextErrors.altText = "Alt text is mandatory (min 3 characters).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setNotice("Please fix the upload validation errors.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile as File);
    formData.append("altText", newAltText.trim());
    formData.append("usedIn", newUsedIn.trim() || "Media Library");

    busyRef.current = true;
    lastSubmitRef.current = now;
    setBusy(true);
    try {
      const res = await fetch("/api/media", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setNotice(data.error ?? "Upload failed.");
        return;
      }
      setItems(data.media);
      updateSelectedFile(null);
      setNewAltText("");
      setNewUsedIn("Media Library");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setNotice(`Uploaded "${data.item.filename}" to ${data.item.url}.`);
      router.refresh();
    } catch {
      setNotice("Network error while uploading image.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const saveItemMeta = async (item: CmsMediaItem) => {
    if (busyRef.current) return;
    const altText = (draftAlts[item.id] ?? item.altText).trim();
    const usedIn = (draftUsedIn[item.id] ?? item.usedIn).trim() || "Media Library";
    if (altText.length < 3) {
      setNotice("Alt text must be at least 3 characters.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ altText, usedIn }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Failed to update media details.");
        return;
      }
      setItems(data.media);
      setNotice(`Saved metadata for "${item.filename}".`);
      router.refresh();
    } catch {
      setNotice("Network error while updating media details.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const deleteItem = async (item: CmsMediaItem) => {
    if (busyRef.current) return;
    if (!window.confirm(`Delete "${item.filename}"? This removes the file from disk if uploaded.`)) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setItems(data.media);
        setSelectedIds((prev) => prev.filter((id) => id !== item.id));
        setNotice(`Deleted "${item.filename}".`);
        router.refresh();
      } else {
        setNotice(data.error ?? "Failed to delete media item.");
      }
    } catch {
      setNotice("Network error while deleting media item.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const bulkDeleteSelected = async () => {
    if (busyRef.current || selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Delete ${selectedIds.length} selected media file(s)? Uploaded files will also be removed from disk.`,
      )
    ) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json();
      if (res.ok) {
        setItems(data.media);
        setSelectedIds([]);
        setNotice(`Deleted ${data.deletedCount} media file(s).`);
        router.refresh();
      } else {
        setNotice(data.error ?? "Failed to bulk delete media files.");
      }
    } catch {
      setNotice("Network error while deleting media files.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const copyUrl = async (url: string) => {
    await navigator.clipboard?.writeText(url).catch(() => {});
    setNotice(`Copied URL: ${url}`);
  };

  const errorEntries = Object.entries(errors);

  return (
    <div className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Real File Upload Form */}
      <form
        onSubmit={handleUpload}
        noValidate
        autoComplete="off"
        className="space-y-4 border border-black p-5"
      >
        <h2 className="text-base font-bold">
          Upload Image to /public/uploads/ (Alt Text Mandatory · Max 5 MB)
        </h2>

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

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="media-file" className="mb-1 block text-xs font-bold uppercase">
              Image File *
            </label>
            <input
              id="media-file"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={(e) => updateSelectedFile(e.target.files?.[0] ?? null)}
              className="w-full border border-black bg-white px-2 py-1.5 text-xs text-black"
            />
            {errors.file && <p className="mt-1 text-xs font-bold">Error: {errors.file}</p>}
          </div>
          <div>
            <label htmlFor="media-alt" className="mb-1 block text-xs font-bold uppercase">
              Alt Text * (Required)
            </label>
            <input
              id="media-alt"
              type="text"
              value={newAltText}
              onChange={(e) => setNewAltText(e.target.value)}
              placeholder="Descriptive alt text for SEO & accessibility"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.altText && <p className="mt-1 text-xs font-bold">Error: {errors.altText}</p>}
          </div>
          <div>
            <label htmlFor="media-used-in" className="mb-1 block text-xs font-bold uppercase">
              Used In (optional)
            </label>
            <input
              id="media-used-in"
              type="text"
              value={newUsedIn}
              onChange={(e) => setNewUsedIn(e.target.value)}
              placeholder="e.g., Package: Meghalaya"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>

        {previewUrl && (
          <div className="flex items-center gap-4 border border-black p-3 text-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={newAltText || "Selected file preview"}
              className="h-16 w-24 border border-black object-cover"
            />
            <div>
              <p className="font-bold">Ready to upload: {selectedFile?.name}</p>
              <p>{selectedFile ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB` : ""}</p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="border border-black px-4 py-2 text-xs font-bold disabled:opacity-40"
        >
          {busy ? "Uploading..." : "+ Upload Image"}
        </button>
      </form>

      {/* Toolbar */}
      <div className="space-y-3 border border-black p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <input
            type="text"
            aria-label="Search media files"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename, alt text, usage, or URL..."
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          />
          <select
            aria-label="Filter media by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as "all" | "uploaded" | "seeded")}
            className="border border-black bg-white px-3 py-2 text-sm text-black"
          >
            <option value="all">All Media Files</option>
            <option value="uploaded">Uploaded Files (/uploads/)</option>
            <option value="seeded">Seeded Placeholder Assets</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                aria-label="Select all visible media files"
                checked={allFilteredSelected}
                disabled={filtered.length === 0}
                onChange={toggleSelectAll}
              />
              <span>Select All</span>
            </label>
            <span>
              Showing <strong>{filtered.length}</strong> of {items.length} files ·{" "}
              <strong>{selectedIds.length}</strong> selected
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="border border-black px-2 py-0.5 underline"
              >
                Reset Filters
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || selectedIds.length === 0}
              onClick={() => void bulkDeleteSelected()}
              className="border border-black px-3 py-1 disabled:opacity-40"
            >
              Bulk Delete
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`border border-black px-3 py-1 ${viewMode === "grid" ? "font-bold underline" : ""}`}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`border border-black px-3 py-1 ${viewMode === "list" ? "font-bold underline" : ""}`}
            >
              List
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="border border-black p-8 text-center text-sm">
          <p className="font-bold">No media files match your current filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 border border-black px-3 py-1 text-xs font-bold"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const currentAlt = draftAlts[item.id] ?? item.altText;
            const currentUsedIn = draftUsedIn[item.id] ?? item.usedIn;
            const isUploaded = item.url.startsWith("/uploads/");
            return (
              <article key={item.id} className="space-y-3 border border-black p-4">
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.filename}`}
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelect(item.id)}
                    />
                    <span className="font-bold">{isUploaded ? "Uploaded" : "Seeded"}</span>
                  </label>
                  <span>{item.size}</span>
                </div>
                <div className="flex h-36 items-center justify-center overflow-hidden border border-black p-2 text-center text-xs">
                  {isUploaded ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.url}
                      alt={item.altText}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span>[Image Preview: {item.filename}]</span>
                  )}
                </div>
                <div className="space-y-0.5 text-xs">
                  <p className="break-all font-bold">{item.filename}</p>
                  <p>
                    {item.dimensions} · {item.uploadedAt}
                  </p>
                  <p className="break-all">
                    URL: <code>{item.url}</code>
                  </p>
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase">Alt Text</label>
                    <input
                      type="text"
                      aria-label={`Alt text for ${item.filename}`}
                      value={currentAlt}
                      onChange={(e) =>
                        setDraftAlts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-full border border-black bg-white px-2 py-1 text-xs text-black"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase">Used In</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label={`Used in for ${item.filename}`}
                        value={currentUsedIn}
                        onChange={(e) =>
                          setDraftUsedIn((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="w-full border border-black bg-white px-2 py-1 text-xs text-black"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveItemMeta(item)}
                        className="border border-black px-2 py-1 text-xs font-bold disabled:opacity-40"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void copyUrl(item.url)}
                    className="border border-black px-3 py-1 text-xs"
                  >
                    Copy URL
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void deleteItem(item)}
                    className="border border-black px-3 py-1 text-xs disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto border border-black">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-black">
                <th className="p-3 font-bold">Select</th>
                <th className="p-3 font-bold">Filename</th>
                <th className="p-3 font-bold">Alt Text</th>
                <th className="p-3 font-bold">Used In</th>
                <th className="p-3 font-bold">Details</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const currentAlt = draftAlts[item.id] ?? item.altText;
                const currentUsedIn = draftUsedIn[item.id] ?? item.usedIn;
                return (
                  <tr key={item.id} className="border-b border-black last:border-b-0">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.filename}`}
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleSelect(item.id)}
                      />
                    </td>
                    <td className="p-3">
                      <p className="font-bold">{item.filename}</p>
                      <code>{item.url}</code>
                    </td>
                    <td className="p-3">
                      <input
                        type="text"
                        aria-label={`Alt text for ${item.filename}`}
                        value={currentAlt}
                        onChange={(e) =>
                          setDraftAlts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="w-full border border-black bg-white px-2 py-1 text-xs text-black"
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <input
                          type="text"
                          aria-label={`Used in for ${item.filename}`}
                          value={currentUsedIn}
                          onChange={(e) =>
                            setDraftUsedIn((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-full border border-black bg-white px-2 py-1 text-xs text-black"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void saveItemMeta(item)}
                          className="border border-black px-2 py-1 font-bold disabled:opacity-40"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      {item.dimensions} · {item.size}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void copyUrl(item.url)}
                          className="border border-black px-2 py-1"
                        >
                          Copy URL
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void deleteItem(item)}
                          className="border border-black px-2 py-1 disabled:opacity-40"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
