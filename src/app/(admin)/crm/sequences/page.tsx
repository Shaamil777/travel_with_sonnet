import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import { getWhatsAppMode } from "@/lib/whatsapp";
import { serializeEnrollment, serializeSequence } from "@/lib/crmSerializers";
import { SequencesManager } from "@/components/crm/sequences/SequencesManager";

export const instant = false;

export const metadata: Metadata = {
  title: "WhatsApp Drip Sequences | CRM — Travel with Sonnet",
};

export default async function CrmSequencesPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login?next=/crm/sequences");

  if (user.role !== "ADMIN") {
    return (
      <div className="space-y-4 border border-black bg-white p-6 text-black">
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

  const [sequences, enrollments] = await Promise.all([
    prisma.dripSequence.findMany({
      include: { steps: { orderBy: { stepNumber: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.sequenceEnrollment.findMany({
      include: {
        lead: { select: { name: true } },
        sequence: { include: { steps: { select: { id: true } } } },
      },
      orderBy: { enrollmentDate: "desc" },
      take: 100,
    }),
  ]);

  return (
    <SequencesManager
      initialSequences={sequences.map(serializeSequence)}
      initialEnrollments={enrollments.map(serializeEnrollment)}
      whatsappMode={getWhatsAppMode()}
    />
  );
}
