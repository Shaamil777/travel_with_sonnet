import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logLeadActivity } from "@/lib/leadActivity";

type Assignee = { id: string; name: string };

export async function getNextAssignee(
  tx?: Prisma.TransactionClient,
): Promise<Assignee | null> {
  if (!tx) return prisma.$transaction(getNextAssignee);

  // All lead sources share this lock until the transaction commits or rolls back.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('lead-auto-assignment'))`;

  const eligible = { role: "STAFF", status: "ACTIVE", autoAssignEnabled: true } as const;
  const next = await tx.user.findFirst({
    where: eligible,
    orderBy: [
      { lastAutoAssignedAt: { sort: "asc", nulls: "first" } },
      { createdAt: "asc" },
      { id: "asc" },
    ],
    select: { id: true },
  });
  if (!next) return null;

  // Keep turns strictly ordered even if two requests share a millisecond.
  const { _max } = await tx.user.aggregate({
    where: eligible,
    _max: { lastAutoAssignedAt: true },
  });
  const lastTurn = _max.lastAutoAssignedAt?.getTime() ?? 0;
  return tx.user.update({
    where: { id: next.id, ...eligible },
    data: { lastAutoAssignedAt: new Date(Math.max(Date.now(), lastTurn + 1)) },
    select: { id: true, name: true },
  });
}

export async function getNextAssigneeId(): Promise<string | null> {
  return (await getNextAssignee())?.id ?? null;
}

// Run after creation so an assignment failure leaves the new lead intact.
export async function autoAssignNewLead(leadId: string) {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const assignee = await getNextAssignee(tx);
      if (!assignee) return null;

      const lead = await tx.lead.update({
        where: { id: leadId, assignedToUserId: null },
        data: { assignedToUserId: assignee.id },
      });
      return { lead, assignee };
    });
    if (!result) return null;

    await logLeadActivity({
      leadId,
      activityType: "ASSIGNED",
      description: `Auto-assigned to ${result.assignee.name}.`,
    });
    return result.lead;
  } catch (error) {
    console.error(`Auto-assignment failed for lead ${leadId}:`, error);
    return null;
  }
}
