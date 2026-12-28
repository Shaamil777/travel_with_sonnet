import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { serializeUser } from "@/lib/crmSerializers";
import { ManualLeadForm } from "@/components/crm/leads/ManualLeadForm";

export const instant = false;

export const metadata: Metadata = {
  title: "Add Manual Lead | CRM — Travel with Sonnet",
};

export default async function CrmNewLeadPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login");

  const activeStaff = await prisma.user.findMany({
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
  });

  return (
    <div className="space-y-6 bg-white text-black">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-xs">
            <Link href="/crm" className="underline">
              CRM
            </Link>{" "}
            /{" "}
            <Link href="/crm/leads" className="underline">
              Leads
            </Link>{" "}
            / <span>Add Manual Lead</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold">Add Manual Lead</h1>
          <p className="mt-1 text-xs">
            Record phone, walk-in, referral, or other offline customer enquiries.
          </p>
        </div>
        <Link href="/crm/leads" className="border border-black px-3 py-1.5 text-xs">
          ← Back to Leads
        </Link>
      </div>

      <ManualLeadForm staffUsers={activeStaff.map(serializeUser)} isAdmin={user.role === "ADMIN"} />
    </div>
  );
}
