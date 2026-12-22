import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { formatCrmZodErrors, sequenceCreateSchema } from "@/lib/crmValidation";
import { serializeEnrollment, serializeSequence } from "@/lib/crmSerializers";

export async function GET() {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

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

  return NextResponse.json({
    sequences: sequences.map(serializeSequence),
    enrollments: enrollments.map(serializeEnrollment),
  });
}

export async function POST(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = sequenceCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  const created = await prisma.dripSequence.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description || null,
      trigger: parsed.data.trigger,
      status: parsed.data.status,
      createdByUserId: auth.user.id,
      steps: {
        create: parsed.data.steps.map((step, index) => ({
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
    },
    include: { steps: { orderBy: { stepNumber: "asc" } } },
  });

  revalidatePath("/crm/sequences");

  return NextResponse.json({ sequence: serializeSequence(created) }, { status: 201 });
}
