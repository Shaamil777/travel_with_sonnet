import type { Metadata } from "next";
import Link from "next/link";
import { readCmsStore } from "@/lib/cmsStore";
import { CmsBannerManager } from "@/components/cms/CmsBannerManager";

export const instant = false;

export const metadata: Metadata = {
  title: "Hero Banners | CMS — Travel with Sonnet",
};

export default async function CmsBannersPage() {
  const store = await readCmsStore();

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">05 / Banner Management</p>
          <h1 className="mt-1 text-2xl font-bold">Homepage Hero Banners</h1>
          <p className="mt-1 text-sm">
            Add, edit, reorder, activate, or deactivate promotional hero banners displayed on the
            public homepage.
          </p>
        </div>
        <Link href="/" className="border border-black px-3 py-1.5 text-xs">
          View Homepage →
        </Link>
      </div>

      <CmsBannerManager initialBanners={store.banners} />
    </div>
  );
}
