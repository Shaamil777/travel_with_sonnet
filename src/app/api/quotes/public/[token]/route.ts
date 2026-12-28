import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isQuoteExpired } from "@/lib/quotes";

// GET - Fetch public quotation using token
export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;

  const quote = await prisma.quote.findUnique({
    where: { token },

    select: {
      title: true,
      destination: true,
      travelDate: true,
      travelersCount: true,
      pricePerPerson: true,
      discount: true,
      totalAmount: true,
      inclusions: true,
      exclusions: true,
      notes: true,
      validUntil: true,
      status: true,
    },
  });

  if (!quote) {
    return NextResponse.json(
      { error: "Quote not found" },
      { status: 404 }
    );
  }

  const isExpired = isQuoteExpired(quote);
  return NextResponse.json(
    {
      quote: {
        ...quote,
        status: isExpired ? "EXPIRED" : quote.status,
        isExpired,
      },
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}
