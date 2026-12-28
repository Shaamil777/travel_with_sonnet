import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { serializeActivity, serializeLead, serializeUser } from "@/lib/crmSerializers";
import { CrmDashboardView } from "@/components/crm/dashboard/CrmDashboardView";

export const instant = false;

export const metadata: Metadata = {
  title: "CRM Dashboard | Travel with Sonnet",
};

export default async function CrmDashboardPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login");

  const leadWhere = user.role === "ADMIN" ? {} : { assignedToUserId: user.id };

  const [leads, activities, users] = await Promise.all([
    prisma.lead.findMany({
      where: leadWhere,
      orderBy: { createdAt: "desc" },
    }),
    prisma.leadActivity.findMany({
      where: user.role === "ADMIN" ? {} : { lead: { assignedToUserId: user.id } },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.user.findMany({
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
    }),
  ]);

  return (
    <CrmDashboardView
      leads={leads.map(serializeLead)}
      activities={activities.map(serializeActivity)}
      users={users.map(serializeUser)}
      isAdmin={user.role === "ADMIN"}
      scopeLabel={
        user.role === "ADMIN"
          ? "Viewing all agency leads (Admin)"
          : `Viewing leads assigned to ${user.name} (Staff)`
      }
    />
  );
}
