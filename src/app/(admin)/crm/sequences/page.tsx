import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { CRM_DEMO_ENROLLMENTS, CRM_DEMO_SEQUENCES } from "@/data/crm";
import { SequencesManager } from "@/components/crm/sequences/SequencesManager";

export const instant = false;

export const metadata: Metadata = {
  title: "WhatsApp Drip Sequences | CRM — Travel with Sonnet",
};

export default async function CrmSequencesPage() {
  const user = await getCurrentCrmUser();
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="space-y-4 border border-black p-6 bg-white text-black">
        <p className="text-xs font-bold uppercase">403 — Restricted Access</p>
        <h1 className="text-xl font-bold">Admin Access Required</h1>
        <p className="text-sm">
          Only administrators can configure WhatsApp drip sequences and automation rules.
        </p>
        <Link href="/crm" className="inline-block border border-black px-4 py-2 text-xs font-bold">
          ← Back to CRM Dashboard
        </Link>
      </div>
    );
  }

  return (
    <SequencesManager
      initialSequences={CRM_DEMO_SEQUENCES}
      initialEnrollments={CRM_DEMO_ENROLLMENTS}
    />
  );
}
