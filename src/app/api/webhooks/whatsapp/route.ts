import { NextResponse } from "next/server";
import type { MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCrmUser } from "@/lib/crmAuth";
import { getWhatsAppMode } from "@/lib/whatsapp";

function mapMetaStatus(raw: string | undefined): MessageStatus | null {
  switch ((raw ?? "").toLowerCase()) {
    case "sent":
      return "SENT";
    case "delivered":
      return "DELIVERED";
    case "read":
      return "READ";
    case "failed":
      return "FAILED";
    default:
      return null;
  }
}

/**
 * Meta WhatsApp Cloud API Webhook verification challenge.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

  if (mode === "subscribe" && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

/**
 * Handles:
 * 1. Standard Meta Cloud API delivery status webhook callbacks.
 * 2. Sandbox delivery status simulation for QA when WhatsApp mode is SANDBOX.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  // Sandbox simulation shortcut for authenticated CRM users during QA
  if (body.sandboxSimulate === true) {
    if (getWhatsAppMode() !== "SANDBOX") {
      return NextResponse.json(
        { error: "Sandbox simulation is only available in Sandbox mode." },
        { status: 400 },
      );
    }
    const auth = await requireCrmUser();
    if (!auth.authorized) return auth.response;

    const messageId = typeof body.messageId === "string" ? body.messageId : "";
    const mapped = mapMetaStatus(typeof body.status === "string" ? body.status : undefined);
    const failureReason =
      typeof body.failureReason === "string" ? body.failureReason : null;

    if (!messageId || !mapped) {
      return NextResponse.json(
        { error: "Provide valid messageId and status (DELIVERED, READ, FAILED)." },
        { status: 400 },
      );
    }

    const updated = await prisma.whatsAppMessage.update({
      where: { id: messageId },
      data: {
        deliveryStatus: mapped,
        failureReason: mapped === "FAILED" ? failureReason ?? "Simulated failure" : null,
      },
    });

    return NextResponse.json({
      updated: 1,
      messageId: updated.id,
      deliveryStatus: updated.deliveryStatus,
    });
  }

  // Standard Meta WhatsApp Business Platform webhook payload
  let updatedCount = 0;
  const entries = Array.isArray(body.entry) ? body.entry : [];

  for (const entry of entries) {
    const changes = Array.isArray((entry as { changes?: unknown[] }).changes)
      ? ((entry as { changes: unknown[] }).changes)
      : [];

    for (const change of changes) {
      const value = (change as { value?: { statuses?: unknown[] } }).value;
      const statuses = Array.isArray(value?.statuses) ? value.statuses : [];

      for (const st of statuses) {
        const statusObj = st as {
          id?: string;
          status?: string;
          errors?: { title?: string; message?: string }[];
        };
        const externalId = statusObj.id;
        const mapped = mapMetaStatus(statusObj.status);
        if (!externalId || !mapped) continue;

        const errMsg =
          statusObj.errors?.[0]?.message || statusObj.errors?.[0]?.title || null;

        const result = await prisma.whatsAppMessage.updateMany({
          where: { externalMessageId: externalId },
          data: {
            deliveryStatus: mapped,
            failureReason: mapped === "FAILED" ? errMsg ?? "Delivery failed" : null,
          },
        });
        updatedCount += result.count;
      }
    }
  }

  return NextResponse.json({ ok: true, updated: updatedCount });
}
