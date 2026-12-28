import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { canAccessLead, requireCrmUser } from "@/lib/crmAuth";
import { formatCrmZodErrors, updateQuoteSchema } from "@/lib/crmValidation";
import { prisma } from "@/lib/prisma";

type QuoteContext = { params: Promise<{ id: string }> };

async function getAuthorizedQuote(context: QuoteContext) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const { id } = await context.params;
  const quote = await prisma.quote.findUnique({
    where: { id },
    select: {
      id: true,
      updatedAt: true,
      pricePerPerson: true,
      travelersCount: true,
      discount: true,
      lead: { select: { assignedToUserId: true } },
    },
  });

  if (!quote) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }
  if (!canAccessLead(auth.user, quote.lead)) {
    return NextResponse.json(
      { error: "Forbidden: lead is not assigned to you" },
      { status: 403 },
    );
  }

  // Keep the pricing and staff assignment checks valid through the write.
  const where = {
    id,
    updatedAt: quote.updatedAt,
    ...(auth.user.role === "ADMIN" ? {} : { lead: { assignedToUserId: auth.user.id } }),
  };
  return { quote, where };
}

function handleWriteError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return NextResponse.json(
      { error: "The quote or lead changed. Refresh before trying again." },
      { status: 409 },
    );
  }
  throw error;
}

export async function PATCH(req: Request, context: QuoteContext) {
  const access = await getAuthorizedQuote(context);
  if (access instanceof NextResponse) return access;

  const body = await req.json().catch(() => null);
  const parsed = updateQuoteSchema(access.quote).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors: formatCrmZodErrors(parsed.error) },
      { status: 400 },
    );
  }

  try {
    // A customer can accept while WhatsApp is sending. Guard the actual write.
    const where: Prisma.QuoteWhereUniqueInput = parsed.data.status === "SENT"
      ? { ...access.where, status: { in: ["DRAFT", "SENT"] }, validUntil: { gte: new Date() } }
      : access.where;
    const quote = await prisma.quote.update({ where, data: parsed.data });
    return NextResponse.json({ quote });
  } catch (error) {
    return handleWriteError(error);
  }
}

export async function DELETE(_req: Request, context: QuoteContext) {
  const access = await getAuthorizedQuote(context);
  if (access instanceof NextResponse) return access;

  try {
    await prisma.quote.delete({ where: access.where });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleWriteError(error);
  }
}
