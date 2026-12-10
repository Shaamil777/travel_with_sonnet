"use client";

export interface SeoFormValues {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
}

interface SeoFieldsSectionProps {
  values: SeoFormValues;
  onChange: (next: SeoFormValues) => void;
  errors?: Record<string, string>;
}

export function SeoFieldsSection({ values, onChange, errors = {} }: SeoFieldsSectionProps) {
  const update = (field: keyof SeoFormValues, value: string) => {
    onChange({ ...values, [field]: value });
  };

  return (
    <fieldset className="space-y-4 border border-black p-5">
      <legend className="px-2 text-xs font-bold uppercase tracking-wider">
        SEO &amp; Open Graph Metadata (FR03)
      </legend>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">
            Meta Title ({values.metaTitle.length}/60 recommended)
          </label>
          <input
            type="text"
            value={values.metaTitle}
            onChange={(e) => update("metaTitle", e.target.value)}
            placeholder="Page or package SEO title"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {errors["seo.metaTitle"] && (
            <p className="mt-1 text-xs font-bold">Error: {errors["seo.metaTitle"]}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">Canonical URL</label>
          <input
            type="text"
            value={values.canonicalUrl}
            onChange={(e) => update("canonicalUrl", e.target.value)}
            placeholder="https://travelsonnet.com/..."
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {errors["seo.canonicalUrl"] && (
            <p className="mt-1 text-xs font-bold">Error: {errors["seo.canonicalUrl"]}</p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase">
          Meta Description ({values.metaDescription.length}/160 recommended)
        </label>
        <textarea
          rows={2}
          value={values.metaDescription}
          onChange={(e) => update("metaDescription", e.target.value)}
          placeholder="Concise search snippet description..."
          className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
        />
        {errors["seo.metaDescription"] && (
          <p className="mt-1 text-xs font-bold">Error: {errors["seo.metaDescription"]}</p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase">
          Meta Keywords (comma-separated)
        </label>
        <input
          type="text"
          value={values.metaKeywords}
          onChange={(e) => update("metaKeywords", e.target.value)}
          placeholder="meghalaya group tour, travel with sonnet, strangers camp"
          className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
        />
      </div>

      <div className="grid gap-4 border-t border-black pt-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase">OG Title</label>
          <input
            type="text"
            value={values.ogTitle}
            onChange={(e) => update("ogTitle", e.target.value)}
            placeholder="Defaults to Meta Title"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">OG Description</label>
          <input
            type="text"
            value={values.ogDescription}
            onChange={(e) => update("ogDescription", e.target.value)}
            placeholder="Defaults to Meta Description"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase">OG Image URL</label>
          <input
            type="text"
            value={values.ogImage}
            onChange={(e) => update("ogImage", e.target.value)}
            placeholder="/uploads/og-cover.jpg"
            className="w-full border border-black bg-white px-3 py-2 text-sm text-black"
          />
          {errors["seo.ogImage"] && (
            <p className="mt-1 text-xs font-bold">Error: {errors["seo.ogImage"]}</p>
          )}
        </div>
      </div>
    </fieldset>
  );
}
