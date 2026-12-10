import type { Metadata } from "next";
import Link from "next/link";
import { readCmsStore } from "@/lib/cmsStore";
import { CmsPackageList } from "@/components/cms/CmsPackageList";

export const instant = false;

export const metadata: Metadata = {
  title: "Travel Packages | CMS — Travel with Sonnet",
};

export default async function CmsPackagesPage() {
  const store = await readCmsStore();

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider">03 / Travel Package Management</p>
          <h1 className="mt-1 text-2xl font-bold">Travel Packages</h1>
          <p className="mt-1 text-sm">
            Create, edit, duplicate, feature, publish, or archive travel packages.
          </p>
        </div>
        <Link href="/cms/packages/new" className="border border-black px-4 py-2 text-sm font-bold">
          + Add Travel Package
        </Link>
      </div>

      <CmsPackageList initialPackages={store.packages} />
    </div>
  );
}
