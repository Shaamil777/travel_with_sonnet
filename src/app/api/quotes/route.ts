import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  canAccessLead,
  requireCrmUser,
} from "@/lib/crmAuth";

import {
  createQuoteSchema,
  formatCrmZodErrors,
} from "@/lib/crmValidation";
// GET - Fetch all quotes for a specific lead
export async function GET(req: Request) {
  const auth = await requireCrmUser();

  if (!auth.authorized) {
    return auth.response;
  }

  const { searchParams } = new URL(req.url);
  const leadId = searchParams.get("leadId")?.trim();

  if (!leadId) {
    return NextResponse.json(
      { error: "Lead ID is required" },
      { status: 400 }
    );
  }

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: {
      id: true,
      assignedToUserId: true,
    },
  });

  if (!lead) {
    return NextResponse.json(
      { error: "Lead not found" },
      { status: 404 }
    );
  }

  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json(
      { error: "Forbidden: lead is not assigned to you" },
      { status: 403 }
    );
  }

  const quotes = await prisma.quote.findMany({
    where: { leadId },
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json({ quotes });
}
// POST - Create a new quote
export async function POST(req: Request) {
  const auth = await requireCrmUser();

  if (!auth.authorized) {
    return auth.response;
  }

  const body = await req.json().catch(() => null);

  const parsed = createQuoteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatCrmZodErrors(parsed.error),
      },
      { status: 400 }
    );
  }

  const lead = await prisma.lead.findUnique({
    where: { id: parsed.data.leadId },
    select: {
      id: true,
      assignedToUserId: true,
    },
  });

  if (!lead) {
    return NextResponse.json(
      { error: "Lead not found" },
      { status: 404 }
    );
  }

  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json(
      { error: "Forbidden: lead is not assigned to you" },
      { status: 403 }
    );
  }

  const token = randomBytes(16).toString("hex");

  const quote = await prisma.quote.create({
    data: {
      ...parsed.data,
      token,
      createdById: auth.user.id,
      status: "DRAFT",
    },
  });

  return NextResponse.json(
    { quote },
    { status: 201 }
  );
}