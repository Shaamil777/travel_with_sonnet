"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CmsMediaItem } from "@/data/cms";
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/cmsValidation";

export function CmsMediaLibrary({ initialMedia }: { initialMedia: CmsMediaItem[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<CmsMediaItem[]>(initialMedia);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [newAltText, setNewAltText] = useState("");
  const [newUsedIn, setNewUsedIn] = useState("Media Library");
  const [draftAlts, setDraftAlts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      `${item.filename} ${item.altText} ${item.usedIn}`.toLowerCase().includes(q),
    );
  }, [items, search]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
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
      setSelectedFile(null);
      setNewAltText("");
      setNewUsedIn("Media Library");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setNotice(`Uploaded "${data.item.filename}" to ${data.item.url}.`);
      router.refresh();
    } catch {
      setNotice("Network error while uploading image.");
    } finally {
      setBusy(false);
    }
  };

  const saveAltText = async (item: CmsMediaItem) => {
    const altText = (draftAlts[item.id] ?? item.altText).trim();
    if (altText.length < 3) {
      setNotice("Alt text must be at least 3 characters.");
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ altText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error ?? "Failed to update alt text.");
        return;
      }
      setItems(data.media);
      setNotice(`Saved alt text for "${item.filename}".`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const deleteItem = async (item: CmsMediaItem) => {
    if (!window.confirm(`Delete "${item.filename}"?`)) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/media/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setItems(data.media);
        setNotice(`Deleted "${item.filename}".`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const copyUrl = async (url: string) => {
    await navigator.clipboard?.writeText(url).catch(() => {});
    setNotice(`Copied URL: ${url}`);
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div role="status" className="border border-black p-3 text-xs">
          <strong>Status:</strong> {notice}
        </div>
      )}

      {/* Real File Upload Form */}
      <form onSubmit={handleUpload} noValidate className="space-y-4 border border-black p-5">
        <h2 className="text-base font-bold">
          Upload Image to /public/uploads/ (Alt Text Mandatory · Max 5 MB)
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Image File *</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="w-full border border-black bg-white px-2 py-1.5 text-xs text-black"
            />
            {errors.file && <p className="mt-1 text-xs font-bold">Error: {errors.file}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Alt Text * (Required)</label>
            <input
              type="text"
              value={newAltText}
              onChange={(e) => setNewAltText(e.target.value)}
              placeholder="Descriptive alt text for SEO & accessibility"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
            {errors.altText && <p className="mt-1 text-xs font-bold">Error: {errors.altText}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase">Used In (optional)</label>
            <input
              type="text"
              value={newUsedIn}
              onChange={(e) => setNewUsedIn(e.target.value)}
              placeholder="e.g., Package: Meghalaya"
              className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="border border-black px-4 py-2 text-xs font-bold disabled:opacity-40"
        >
          {busy ? "Uploading..." : "+ Upload Image"}
        </button>
      </form>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by filename, alt text, or usage..."
          className="w-full max-w-md border border-black bg-white px-3 py-2 text-sm text-black"
        />
        <div className="flex items-center gap-2 text-xs">
          <span>
            {filtered.length} of {items.length} files
          </span>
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

      {/* Grid or List */}
      {viewMode === "grid" ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const currentAlt = draftAlts[item.id] ?? item.altText;
            const isUploaded = item.url.startsWith("/uploads/");
            return (
              <article key={item.id} className="space-y-3 border border-black p-4">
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
                <div className="text-xs">
                  <p className="font-bold">{item.filename}</p>
                  <p>
                    {item.dimensions} · {item.size} · {item.uploadedAt}
                  </p>
                  <p>
                    URL: <code>{item.url}</code>
                  </p>
                  <p>Used in: {item.usedIn}</p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Alt Text</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={currentAlt}
                      onChange={(e) =>
                        setDraftAlts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-full border border-black bg-white px-2 py-1 text-xs text-black"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void saveAltText(item)}
                      className="border border-black px-2 py-1 text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>
                <div className="flex justify-between gap-2">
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
                    className="border border-black px-3 py-1 text-xs"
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
                <th className="p-3 font-bold">Filename</th>
                <th className="p-3 font-bold">Alt Text</th>
                <th className="p-3 font-bold">Details</th>
                <th className="p-3 font-bold">Used In</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const currentAlt = draftAlts[item.id] ?? item.altText;
                return (
                  <tr key={item.id} className="border-b border-black last:border-b-0">
                    <td className="p-3">
                      <p className="font-bold">{item.filename}</p>
                      <code>{item.url}</code>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={currentAlt}
                          onChange={(e) =>
                            setDraftAlts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-full border border-black bg-white px-2 py-1 text-xs text-black"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void saveAltText(item)}
                          className="border border-black px-2 py-1 font-bold"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      {item.dimensions} · {item.size}
                    </td>
                    <td className="p-3">{item.usedIn}</td>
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
                          className="border border-black px-2 py-1"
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
