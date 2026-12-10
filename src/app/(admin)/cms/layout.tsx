import type { ReactNode } from "react";
import Link from "next/link";
import { CmsSidebar } from "@/components/cms/CmsSidebar";

export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-black md:flex-row">
      <CmsSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black px-6 py-4">
          <div className="text-sm">
            <span className="font-bold">CMS Workspace</span> · Simple Wireframe Mode
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <Link href="/cms/packages/new" className="border border-black px-3 py-1.5 font-bold">
              + Add Package
            </Link>
            <Link href="/cms/blog/new" className="border border-black px-3 py-1.5 font-bold">
              + Add Blog Post
            </Link>
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
