import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import "../admin.css";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { CmsSidebar } from "@/components/cms/CmsSidebar";
import { CmsHeader } from "@/components/cms/CmsHeader";
import { AdminBottomNav } from "@/components/admin/AdminBottomNav";

async function AuthenticatedCmsShell({ children }: { children: ReactNode }) {
  const user = await getCurrentCrmUser();
  if (!user) {
    redirect("/login?next=/cms");
  }

  if (user.role !== "ADMIN") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-4 py-12 text-black">
        <div className="max-w-md space-y-4 border border-black p-6">
          <p className="text-xs font-bold uppercase">403 — Restricted Access</p>
          <h1 className="text-xl font-bold">Admin Access Required</h1>
          <p className="text-sm">
            CMS content management is restricted to Admin accounts. Staff members can access their
            assigned leads in the CRM.
          </p>
          <Link href="/crm" className="inline-block border border-black px-4 py-2 text-xs font-bold">
            ← Back to CRM Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="admin-theme flex min-h-screen flex-col bg-[var(--admin-bg)] text-[var(--admin-text)] md:flex-row">
      <CmsSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <CmsHeader userName={user.name} role={user.role} />
        <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6">{children}</main>
      </div>
      <AdminBottomNav workspace="CMS" role={user.role} />
    </div>
  );
}

export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-black">
          Loading CMS workspace...
        </div>
      }
    >
      <AuthenticatedCmsShell>{children}</AuthenticatedCmsShell>
    </Suspense>
  );
}
