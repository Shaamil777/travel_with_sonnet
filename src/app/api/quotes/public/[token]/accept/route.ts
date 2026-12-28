import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isQuoteExpired } from "@/lib/quotes";

export async function POST(
  _req: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;

  // Check eligibility in the write so simultaneous clicks only change the quote once.
  const { count } = await prisma.quote.updateMany({
    where: {
      token,
      status: { in: ["DRAFT", "SENT"] },
      validUntil: { gte: new Date() },
    },
    data: { status: "ACCEPTED" },
  });

  if (count === 1) {
    return NextResponse.json({
      message: "Proposal accepted successfully",
      status: "ACCEPTED",
    });
  }

  const quote = await prisma.quote.findUnique({
    where: { token },
    select: { status: true, validUntil: true },
  });

  if (!quote) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }
  if (quote.status === "ACCEPTED") {
    return NextResponse.json({
      message: "Proposal already accepted",
      status: "ACCEPTED",
    });
  }
  if (isQuoteExpired(quote)) {
    return NextResponse.json({ error: "This proposal has expired" }, { status: 410 });
  }
  return NextResponse.json({ error: "Proposal changed. Refresh and try again." }, { status: 409 });
}
