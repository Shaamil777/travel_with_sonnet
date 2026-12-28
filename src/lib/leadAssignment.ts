import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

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
    return await prisma.$transaction(async (tx) => {
      const assignee = await getNextAssignee(tx);
      if (!assignee) return null;

      return tx.lead.update({
        where: { id: leadId, assignedToUserId: null },
        data: {
          assignedToUserId: assignee.id,
          activities: {
            create: {
              activityType: "ASSIGNED",
              description: `Auto-assigned to ${assignee.name}.`,
            },
          },
        },
      });
    });
  } catch (error) {
    console.error(`Auto-assignment failed for lead ${leadId}:`, error);
    return null;
  }
}
