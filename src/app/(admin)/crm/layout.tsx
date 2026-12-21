import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { CrmSidebar } from "@/components/crm/layout/CrmSidebar";
import { CrmHeader } from "@/components/crm/layout/CrmHeader";

async function AuthenticatedCrmShell({ children }: { children: ReactNode }) {
  const user = await getCurrentCrmUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-white text-black md:flex">
      <CrmSidebar role={user.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <CrmHeader userName={user.name} role={user.role} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

export default function CrmLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-black">
          Loading CRM workspace...
        </div>
      }
    >
      <AuthenticatedCrmShell>{children}</AuthenticatedCrmShell>
    </Suspense>
  );
}
