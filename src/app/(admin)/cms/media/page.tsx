import type { Metadata } from "next";
import { readCmsStore } from "@/lib/cmsStore";
import { CmsMediaLibrary } from "@/components/cms/CmsMediaLibrary";

export const instant = false;

export const metadata: Metadata = {
  title: "Media Library | CMS — Travel with Sonnet",
};

export default async function CmsMediaPage() {
  const store = await readCmsStore();

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="border-b border-black pb-4">
        <p className="text-xs uppercase tracking-wider">06 / Media Library</p>
        <h1 className="mt-1 text-2xl font-bold">Media Library</h1>
        <p className="mt-1 text-sm">
          Upload images to <code>/public/uploads/</code>, manage mandatory alt text, and copy image
          URLs for packages, blogs, and banners.
        </p>
      </div>

      <CmsMediaLibrary initialMedia={store.media} />
    </div>
  );
}
