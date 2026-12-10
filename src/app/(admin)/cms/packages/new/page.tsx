import type { Metadata } from "next";
import Link from "next/link";
import { PackageEditorForm } from "@/components/cms/PackageEditorForm";

export const instant = false;

export const metadata: Metadata = {
  title: "New Travel Package | CMS — Travel with Sonnet",
};

export default function CmsNewPackagePage() {
  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs">
            <Link href="/cms" className="underline">
              CMS
            </Link>{" "}
            /{" "}
            <Link href="/cms/packages" className="underline">
              Packages
            </Link>{" "}
            / <span>New Package</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Add New Travel Package</h1>
        </div>
        <Link href="/cms/packages" className="border border-black px-3 py-1.5 text-xs">
          ← Back to Packages
        </Link>
      </div>

      <PackageEditorForm />
    </div>
  );
}
