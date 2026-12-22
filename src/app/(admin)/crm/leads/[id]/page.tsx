import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canAccessLead, getCurrentCrmUser } from "@/lib/crmAuth";
import { getWhatsAppMode } from "@/lib/whatsapp";
import {
  serializeActivity,
  serializeEnrollment,
  serializeLead,
  serializeUser,
  serializeWhatsAppMessage,
} from "@/lib/crmSerializers";
import { LeadDetailWorkspace } from "@/components/crm/leads/LeadDetailWorkspace";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lead = await prisma.lead.findUnique({ where: { id }, select: { name: true } });
  return { title: lead ? `${lead.name} | CRM Lead` : "Lead Not Found | CRM" };
}

export default async function CrmLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      activities: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      whatsappMessages: {
        orderBy: { sentAt: "desc" },
      },
      enrollments: {
        include: {
          sequence: { include: { steps: { select: { id: true } } } },
        },
        orderBy: { enrollmentDate: "desc" },
        take: 1,
      },
    },
  });

  if (!lead) {
    notFound();
  }

  if (!canAccessLead(user, lead)) {
    return (
      <div className="space-y-4 border border-black bg-white p-6 text-black">
        <p className="text-xs font-bold uppercase">403 — Restricted Access</p>
        <h1 className="text-xl font-bold">Lead Not Assigned to You</h1>
        <p className="text-sm">
          You can only view and manage leads assigned to your staff account.
        </p>
        <Link href="/crm/leads" className="inline-block border border-black px-4 py-2 text-xs font-bold">
          ← Back to My Leads
        </Link>
      </div>
    );
  }

  const [activeStaff, enabledSequences] = await Promise.all([
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        lastLoginAt: true,
      },
      orderBy: { name: "asc" },
    }),
    user.role === "ADMIN"
      ? prisma.dripSequence.findMany({
          where: { status: "ENABLED" },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const userNameById = new Map(activeStaff.map((u) => [u.id, u.name]));

  const latestEnrollment = lead.enrollments[0]
    ? serializeEnrollment({ ...lead.enrollments[0], lead: { name: lead.name } })
    : null;

  return (
    <LeadDetailWorkspace
      initialLead={serializeLead(lead)}
      initialActivities={lead.activities.map(serializeActivity)}
      initialMessages={lead.whatsappMessages.map((m) =>
        serializeWhatsAppMessage(
          m,
          m.sentByUserId ? userNameById.get(m.sentByUserId) ?? "CRM User" : "System (Drip)",
        ),
      )}
      initialEnrollment={latestEnrollment}
      staffUsers={activeStaff.map(serializeUser)}
      availableSequences={enabledSequences}
      whatsappMode={getWhatsAppMode()}
      isAdmin={user.role === "ADMIN"}
    />
  );
}
