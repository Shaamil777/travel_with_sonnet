import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import "../admin.css";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { serializeUser } from "@/lib/crmSerializers";
import { CrmSidebar } from "@/components/crm/layout/CrmSidebar";
import { CrmHeader } from "@/components/crm/layout/CrmHeader";
import { AdminBottomNav } from "@/components/admin/AdminBottomNav";

async function AuthenticatedCrmShell({ children }: { children: ReactNode }) {
  const user = await getCurrentCrmUser();
  if (!user) {
    redirect("/login");
  }

  const activeStaff =
    user.role === "ADMIN"
      ? await prisma.user.findMany({
          where: { status: "ACTIVE" },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
            autoAssignEnabled: true,
            createdAt: true,
            lastLoginAt: true,
          },
          orderBy: { name: "asc" },
        })
      : [];

  return (
    <div className="admin-theme min-h-screen bg-[var(--admin-bg)] text-[var(--admin-text)] md:flex">
      <CrmSidebar role={user.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <CrmHeader
          userName={user.name}
          role={user.role}
          staffUsers={activeStaff.map(serializeUser)}
        />
        <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6">{children}</main>
      </div>
      <AdminBottomNav workspace="CRM" role={user.role} />
    </div>
  );
}

export default function CrmLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#fdfbf7] text-sm text-[#1f1829]">
          Loading CRM workspace...
        </div>
      }
    >
      <AuthenticatedCrmShell>{children}</AuthenticatedCrmShell>
    </Suspense>
  );
}
