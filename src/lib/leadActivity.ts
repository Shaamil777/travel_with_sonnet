import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Activity = Prisma.LeadActivityCreateManyInput;

// Audit writes run after the business action. A staff note is itself the
// primary record, so the notes endpoint still saves it directly.
export async function logLeadActivity(data: Activity) {
  try {
    return await prisma.leadActivity.create({ data });
  } catch (error) {
    console.error(`Failed to log ${data.activityType} for lead ${data.leadId}`, error);
    return null;
  }
}

export async function logLeadActivities(leadId: string, entries: Omit<Activity, "leadId">[]) {
  if (!entries.length) return;
  try {
    await prisma.leadActivity.createMany({
      data: entries.map((entry) => ({ ...entry, leadId })),
    });
  } catch (error) {
    console.error(`Failed to log activities for lead ${leadId}`, error);
  }
}

// A failed refresh must not report a saved change as failed or clear the UI's history.
export async function refreshLeadActivities(leadId: string) {
  try {
    return await prisma.leadActivity.findMany({
      where: { leadId },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error(`Failed to refresh activities for lead ${leadId}`, error);
    return undefined;
  }
}
