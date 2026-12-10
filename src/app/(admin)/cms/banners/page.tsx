import type { Metadata } from "next";
import { readCmsStore } from "@/lib/cmsStore";
import { CmsBannerManager } from "@/components/cms/CmsBannerManager";

export const metadata: Metadata = {
  title: "Hero Banners | CMS — Travel with Sonnet",
};

export default async function CmsBannersPage() {
  const store = await readCmsStore();

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="border-b border-black pb-4">
        <p className="text-xs uppercase tracking-wider">05 / Banner Management</p>
        <h1 className="mt-1 text-2xl font-bold">Homepage Hero Banners</h1>
        <p className="mt-1 text-sm">
          Add, edit, reorder, activate, or deactivate promotional hero banners displayed on the
          public homepage.
        </p>
      </div>

      <CmsBannerManager initialBanners={store.banners} />
    </div>
  );
}
