import type { Metadata } from "next";
import { readCmsStore } from "@/lib/cmsStore";
import { CmsPagesList } from "@/components/cms/CmsPagesList";

export const instant = false;

export const metadata: Metadata = {
  title: "Page Management | CMS — Travel with Sonnet",
};

export default async function CmsPagesListPage() {
  const store = await readCmsStore();

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="border-b border-black pb-4">
        <p className="text-xs uppercase tracking-wider">02 / Page Management</p>
        <h1 className="mt-1 text-2xl font-bold">Core Website Pages</h1>
        <p className="mt-1 text-sm">
          Manage every editable section, SEO metadata, live status, preview, and version history for
          Homepage, About Us, and Contact.
        </p>
      </div>

      <CmsPagesList initialPages={store.pages} />
    </div>
  );
}
