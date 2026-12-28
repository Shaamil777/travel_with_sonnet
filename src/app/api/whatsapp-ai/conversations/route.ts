import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logLeadActivity } from "@/lib/leadActivity";
import {
  canAccessLead,
  requireCrmAdmin,
  requireCrmUser,
} from "@/lib/crmAuth";

const phoneQuerySchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .max(40);

const togglePauseSchema = z.object({
  leadId: z.string().trim().min(1, "leadId is required").max(100),
  aiAutoReplyPaused: z.boolean(),
});

interface RawThreadRow {
  phone: string;
  leadId: string | null;
  lastMessage: string;
  lastSenderType: string;
  lastMessageAt: Date;
  messageCount: number | bigint;
}

function formatKolkataTimestamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")} ${hour}:${get("minute")}`;
}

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

export async function GET(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const { searchParams } = new URL(req.url);
  const rawPhone = searchParams.get("phone");

  if (rawPhone !== null) {
    const parsedPhone = phoneQuerySchema.safeParse(rawPhone);
    if (!parsedPhone.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          fieldErrors: formatZodErrors(parsedPhone.error),
        },
        { status: 400 },
      );
    }

    const normalizedPhone = parsedPhone.data.replace(/[^\d]/g, "");
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: "Invalid phone parameter." },
        { status: 400 },
      );
    }

    const rows = await prisma.whatsAppChatMessage.findMany({
      where: { phone: normalizedPhone },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      select: {
        id: true,
        leadId: true,
        phone: true,
        direction: true,
        senderType: true,
        messageText: true,
        externalMessageId: true,
        modelUsed: true,
        createdAt: true,
      },
    });

    const messages = rows.reverse().map((msg) => ({
      id: msg.id,
      leadId: msg.leadId,
      phone: msg.phone,
      direction: msg.direction,
      senderType: msg.senderType,
      messageText: msg.messageText,
      externalMessageId: msg.externalMessageId,
      modelUsed: msg.modelUsed,
      createdAt: formatKolkataTimestamp(msg.createdAt),
    }));

    return NextResponse.json({ messages });
  }

  const rawThreads = await prisma.$queryRaw<RawThreadRow[]>`
    WITH latest_messages AS (
      SELECT DISTINCT ON ("phone")
        "phone",
        "leadId",
        "messageText" AS "lastMessage",
        "senderType" AS "lastSenderType",
        "createdAt" AS "lastMessageAt"
      FROM "whatsapp_chat_messages"
      ORDER BY "phone", "createdAt" DESC, "id" DESC
    ),
    message_counts AS (
      SELECT
        "phone",
        COUNT(*)::int AS "messageCount"
      FROM "whatsapp_chat_messages"
      GROUP BY "phone"
    )
    SELECT
      lm."phone",
      lm."leadId",
      lm."lastMessage",
      lm."lastSenderType",
      lm."lastMessageAt",
      mc."messageCount"
    FROM latest_messages lm
    INNER JOIN message_counts mc ON mc."phone" = lm."phone"
    ORDER BY lm."lastMessageAt" DESC
    LIMIT 50
  `;

  const leadIds = Array.from(
    new Set(
      rawThreads
        .map((row) => row.leadId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  );

  const leads =
    leadIds.length > 0
      ? await prisma.lead.findMany({
          where: { id: { in: leadIds } },
          select: { id: true, name: true, aiAutoReplyPaused: true },
        })
      : [];

  const leadMap = new Map(leads.map((lead) => [lead.id, lead]));

  const threads = rawThreads.map((row) => {
    const lead = row.leadId ? leadMap.get(row.leadId) : undefined;
    return {
      phone: row.phone,
      leadId: lead ? row.leadId : null,
      leadName: lead?.name ?? null,
      aiAutoReplyPaused: lead?.aiAutoReplyPaused ?? false,
      lastMessage: row.lastMessage,
      lastSenderType: row.lastSenderType,
      lastMessageAt: formatKolkataTimestamp(new Date(row.lastMessageAt)),
      messageCount: Number(row.messageCount),
    };
  });

  return NextResponse.json({ threads });
}

export async function POST(req: Request) {
  const auth = await requireCrmUser();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = togglePauseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const lead = await prisma.lead.findUnique({
    where: { id: parsed.data.leadId },
    select: { id: true, assignedToUserId: true, aiAutoReplyPaused: true },
  });

  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  if (!canAccessLead(auth.user, lead)) {
    return NextResponse.json(
      { error: "Forbidden: lead is not assigned to you." },
      { status: 403 },
    );
  }

  if (lead.aiAutoReplyPaused !== parsed.data.aiAutoReplyPaused) {
    await prisma.lead.update({
      where: { id: lead.id },
      data: { aiAutoReplyPaused: parsed.data.aiAutoReplyPaused },
    });
    await logLeadActivity({
      leadId: lead.id,
      userId: auth.user.id,
      activityType: "NOTE_ADDED",
      description: parsed.data.aiAutoReplyPaused
        ? `WhatsApp AI auto-reply paused by ${auth.user.name}.`
        : `WhatsApp AI auto-reply resumed by ${auth.user.name}.`,
      metadata: {
        channel: "WHATSAPP_AI",
        aiAutoReplyPaused: parsed.data.aiAutoReplyPaused,
      },
    });
  }

  return NextResponse.json({
    leadId: lead.id,
    aiAutoReplyPaused: parsed.data.aiAutoReplyPaused,
  });
}
