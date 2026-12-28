import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { serializeUser } from "@/lib/crmSerializers";
import { UsersManager } from "@/components/crm/users/UsersManager";

export const instant = false;

export const metadata: Metadata = {
  title: "Staff & User Management | CRM — Travel with Sonnet",
};

export default async function CrmUsersPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login?next=/crm/users");

  if (user.role !== "ADMIN") {
    return (
      <div className="space-y-4 border border-black bg-white p-6 text-black">
        <p className="text-xs font-bold uppercase">403 — Restricted Access</p>
        <h1 className="text-xl font-bold">Admin Access Required</h1>
        <p className="text-sm">
          Only administrators can create, update, or deactivate staff accounts.
        </p>
        <Link href="/crm" className="inline-block border border-black px-4 py-2 text-xs font-bold">
          ← Back to CRM Dashboard
        </Link>
      </div>
    );
  }

  const users = await prisma.user.findMany({
    where: { status: { not: "DELETED" } },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      autoAssignEnabled: true,
      createdAt: true,
      lastLoginAt: true,
      _count: { select: { leads: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  const assignedLeadCounts: Record<string, number> = {};
  for (const u of users) {
    assignedLeadCounts[u.id] = u._count.leads;
  }

  return (
    <UsersManager
      initialUsers={users.map(serializeUser)}
      assignedLeadCounts={assignedLeadCounts}
      currentUserId={user.id}
    />
  );
}
