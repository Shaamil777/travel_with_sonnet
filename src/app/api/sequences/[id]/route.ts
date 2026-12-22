import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { formatCrmZodErrors, sequenceUpdateSchema } from "@/lib/crmValidation";
import { serializeSequence } from "@/lib/crmSerializers";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.dripSequence.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Drip sequence not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = sequenceUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const data = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    if (data.steps) {
      await tx.dripStep.deleteMany({ where: { sequenceId: id } });
    }

    return tx.dripSequence.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description || null } : {}),
        ...(data.trigger !== undefined ? { trigger: data.trigger } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.steps
          ? {
              steps: {
                create: data.steps.map((step, index) => ({
                  stepNumber: index + 1,
                  stepName: step.stepName,
                  delayValue: step.delayValue,
                  delayUnit: step.delayUnit,
                  templateName: step.templateName,
                  stopIfConverted: step.stopIfConverted,
                  stopIfLost: step.stopIfLost,
                  stopIfOptedOut: step.stopIfOptedOut,
                })),
              },
            }
          : {}),
      },
      include: { steps: { orderBy: { stepNumber: "asc" } } },
    });
  });

  revalidatePath("/crm/sequences");

  return NextResponse.json({ sequence: serializeSequence(updated) });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.dripSequence.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Drip sequence not found." }, { status: 404 });
  }

  await prisma.dripSequence.delete({ where: { id } });

  revalidatePath("/crm/sequences");

  return NextResponse.json({ deleted: true, id });
}
