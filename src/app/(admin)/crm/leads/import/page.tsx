import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentCrmUser } from "@/lib/crmAuth";
import {
  BulkLeadImporter,
  type ImportBatchHistoryItem,
  type StaffOption,
} from "@/components/crm/import/BulkLeadImporter";

export const instant = false;

export const metadata: Metadata = {
  title: "Bulk Lead Import | CRM — Travel with Sonnet",
};

export default async function CrmBulkLeadImportPage() {
  const user = await getCurrentCrmUser();
  if (!user) redirect("/login?next=/crm/leads/import");

  if (user.role !== "ADMIN") {
    return (
      <div className="space-y-4 border border-black bg-white p-6 text-black">
        <p className="text-xs font-bold uppercase">403 — Restricted Access</p>
        <h1 className="text-xl font-bold">Admin Access Required</h1>
        <p className="text-sm">
          Only administrators can import leads in bulk from Google Sheets or CSV files.
        </p>
        <Link
          href="/crm"
          className="inline-block border border-black px-4 py-2 text-xs font-bold"
        >
          ← Back to CRM Dashboard
        </Link>
      </div>
    );
  }

  const [activeStaff, batches] = await Promise.all([
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    }),
    prisma.leadImportBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const userIds = Array.from(new Set(batches.map((b) => b.createdByUserId)));
  const creators =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true },
        })
      : [];
  const creatorMap = new Map(creators.map((c) => [c.id, c.name]));

  const staffOptions: StaffOption[] = activeStaff.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
  }));

  const initialHistory: ImportBatchHistoryItem[] = batches.map((batch) => ({
    id: batch.id,
    sourceType: batch.sourceType,
    sourceLabel: batch.sourceLabel,
    totalRows: batch.totalRows,
    importedCount: batch.importedCount,
    updatedCount: batch.updatedCount,
    skippedCount: batch.skippedCount,
    failedCount: batch.failedCount,
    duplicatePolicy: batch.duplicatePolicy,
    createdByUserId: batch.createdByUserId,
    createdByName: creatorMap.get(batch.createdByUserId) ?? "Unknown User",
    createdAt: batch.createdAt.toISOString(),
  }));

  return (
    <BulkLeadImporter
      staffUsers={staffOptions}
      initialHistory={initialHistory}
    />
  );
}
