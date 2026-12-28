import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { serializeLead, serializeUser } from "@/lib/crmSerializers";
import { LeadsWorkspace } from "@/components/crm/leads/LeadsWorkspace";

export const instant = false;

export const metadata: Metadata = {
  title: "Leads & Pipeline | CRM — Travel with Sonnet",
};

export default async function CrmLeadsPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login");

  const leadWhere = user.role === "ADMIN" ? {} : { assignedToUserId: user.id };

  const [leads, activeStaff] = await Promise.all([
    prisma.lead.findMany({
      where: leadWhere,
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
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
    }),
  ]);

  return (
    <Suspense fallback={<p className="text-sm">Loading leads workspace...</p>}>
      <LeadsWorkspace
        initialLeads={leads.map(serializeLead)}
        staffUsers={activeStaff.map(serializeUser)}
        isAdmin={user.role === "ADMIN"}
      />
    </Suspense>
  );
}
