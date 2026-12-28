import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { stageChangeSummary } from "@/lib/crmConstants";
import { leadStageEnum } from "@/lib/crmValidation";
import { stopActiveEnrollmentsForLead } from "@/lib/dripHelpers";
import { prisma } from "@/lib/prisma";

const id = z.string().trim().min(1);
const ids = z.array(id).min(1).max(500).refine(
  (values) => new Set(values).size === values.length,
  "Select each lead only once.",
);
const bulkSchema = z.discriminatedUnion("action", [
  z.strictObject({ ids, action: z.literal("assign"), assignedToUserId: id.nullable() }),
  z.strictObject({ ids, action: z.literal("stage"), status: leadStageEnum }),
  z.strictObject({ ids, action: z.literal("delete") }),
]);

export async function POST(req: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;
  const { user } = auth;
  const parsed = bulkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const input = parsed.data;
  if (user.role !== "ADMIN" && input.action !== "stage") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const where = { id: { in: input.ids } };
      const leads = await tx.lead.findMany({
        where,
        select: { id: true, status: true, assignedToUserId: true },
      });
      if (leads.length !== input.ids.length) {
        return { error: "Some selected leads no longer exist.", status: 404 };
      }
      if (!leads.every((lead) => canAccessLead(user, lead))) {
        return { error: "You cannot change all selected leads.", status: 403 };
      }

      if (input.action === "delete") {
        await tx.lead.deleteMany({ where });
        return { changedIds: input.ids, stoppedDrips: 0 };
      }

      let assigneeName: string | null = null;
      if (input.action === "assign" && input.assignedToUserId !== null) {
        const staff = await tx.user.findUnique({
          where: { id: input.assignedToUserId },
          select: { name: true, status: true },
        });
        if (!staff || staff.status !== "ACTIVE") {
          return { error: "Select an active assignee.", status: 400 };
        }
        assigneeName = staff.name;
      }

      const changed = leads.filter((lead) => input.action === "assign"
        ? lead.assignedToUserId !== input.assignedToUserId
        : lead.status !== input.status);
      const changedIds = changed.map((lead) => lead.id);
      if (!changedIds.length) return { changedIds, stoppedDrips: 0 };

      await tx.lead.updateMany({
        where: { id: { in: changedIds } },
        data: input.action === "assign"
          ? { assignedToUserId: input.assignedToUserId }
          : { status: input.status },
      });
      await tx.leadActivity.createMany({
        data: changed.map((lead) => ({
          leadId: lead.id,
          userId: user.id,
          activityType: input.action === "stage" ? "STATUS_CHANGED" : "ASSIGNED",
          description: input.action === "stage"
            ? stageChangeSummary(lead.status, input.status, user.name)
            : assigneeName !== null
              ? `${user.name} assigned the lead to ${assigneeName}.`
              : `${user.name} unassigned the lead.`,
        })),
      });

      let stoppedDrips = 0;
      if (input.action === "stage" && (input.status === "CONVERTED" || input.status === "LOST")) {
        stoppedDrips = await stopActiveEnrollmentsForLead(changedIds, input.status, user.id, tx);
      }
      return { changedIds, stoppedDrips };
    }, { isolationLevel: "Serializable" });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    revalidatePath("/crm");
    revalidatePath("/crm/leads");
    if (input.action !== "delete") {
      for (const leadId of result.changedIds) revalidatePath(`/crm/leads/${leadId}`);
    }
    return NextResponse.json({ changed: result.changedIds.length, stoppedDrips: result.stoppedDrips });
  } catch (error) {
    console.error("Bulk lead action failed", error);
    return NextResponse.json({ error: "Could not save the selection. Please retry." }, { status: 500 });
  }
}
