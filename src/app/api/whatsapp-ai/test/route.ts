import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { generateAiReply, getOrCreateAiConfig } from "@/lib/whatsappAiEngine";

const testPlaygroundSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .max(20)
    .optional(),
});

function formatZodErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function POST(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = testPlaygroundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const config = await getOrCreateAiConfig();
  const result = await generateAiReply({
    config,
    customerMessage: parsed.data.message,
    history: parsed.data.history ?? [],
  });

  return NextResponse.json({
    reply: result.reply,
    modelUsed: result.modelUsed,
    packagesInjected: result.packagesInjected,
    extractedLead: result.extractedLead,
  });
}
