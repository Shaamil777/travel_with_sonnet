import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";

const HISTORY_LIMIT = 20;

export async function GET() {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const batches = await prisma.leadImportBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: HISTORY_LIMIT,
    });

    const userIds = Array.from(new Set(batches.map((b) => b.createdByUserId)));
    const users =
      userIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, email: true },
          })
        : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    return NextResponse.json({
      batches: batches.map((batch) => {
        const creator = userMap.get(batch.createdByUserId);
        return {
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
          createdByName: creator?.name ?? "Unknown User",
          createdAt: batch.createdAt.toISOString(),
        };
      }),
    });
  } catch (err) {
    console.error("Lead import history error:", err);
    return NextResponse.json(
      { error: "Unable to load import history right now." },
      { status: 500 },
    );
  }
}
