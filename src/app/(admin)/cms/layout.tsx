import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { CmsSidebar } from "@/components/cms/CmsSidebar";

export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-black md:flex-row">
      <Suspense
        fallback={
          <aside className="w-full border-b border-black bg-white p-5 text-xs text-black md:w-64 md:shrink-0 md:border-b-0 md:border-r">
            Loading navigation...
          </aside>
        }
      >
        <CmsSidebar />
      </Suspense>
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
