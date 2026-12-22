import crypto from "crypto";
import { after, NextResponse } from "next/server";
import type { MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin, requireCrmUser } from "@/lib/crmAuth";
import { getWhatsAppMode } from "@/lib/whatsapp";
import { handleIncomingWhatsAppMessage } from "@/lib/whatsappAiEngine";

interface InboundWebhookMessage {
  phone: string;
  text: string;
  externalMessageId?: string;
  profileName?: string;
}

function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  const expected = `sha256=${expectedHex}`;

  const providedBuf = Buffer.from(signatureHeader, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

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
  const rawBody = await req.text();
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
  const body = parsedBody as Record<string, unknown>;

  // Sandbox inbound message shortcut for authenticated CRM admins during QA
  if (body.sandboxInbound === true) {
    if (getWhatsAppMode() !== "SANDBOX") {
      return NextResponse.json(
        { error: "Sandbox inbound simulation is only available in Sandbox mode." },
        { status: 400 },
      );
    }
    const auth = await requireCrmAdmin();
    if (!auth.authorized) return auth.response;

    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const profileName =
      typeof body.profileName === "string" ? body.profileName.trim() : undefined;

    if (!phone || !text) {
      return NextResponse.json(
        { error: "Provide valid phone and text." },
        { status: 400 },
      );
    }

    const externalMessageId = `wamid.sandbox.in.${Date.now()}.${crypto.randomUUID()}`;
    await handleIncomingWhatsAppMessage({
      phone,
      text,
      externalMessageId,
      profileName,
    });

    return NextResponse.json({ ok: true });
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

  // Verify Meta webhook HMAC-SHA256 signature when WHATSAPP_APP_SECRET is configured
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() || "";
  const canProcessInbound = Boolean(appSecret);

  if (appSecret) {
    const signatureHeader = req.headers.get("x-hub-signature-256");
    if (!verifyMetaSignature(rawBody, signatureHeader, appSecret)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 },
      );
    }
  }

  // Standard Meta WhatsApp Business Platform webhook payload
  let updatedCount = 0;
  const inboundMessages: InboundWebhookMessage[] = [];
  const entries = Array.isArray(body.entry) ? body.entry : [];

  for (const entry of entries) {
    const changes = Array.isArray((entry as { changes?: unknown[] }).changes)
      ? ((entry as { changes: unknown[] }).changes)
      : [];

    for (const change of changes) {
      const value = (
        change as {
          value?: {
            statuses?: unknown[];
            contacts?: unknown[];
            messages?: unknown[];
          };
        }
      ).value;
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

      const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
      const messages = Array.isArray(value?.messages) ? value.messages : [];

      if (messages.length > 0) {
        if (!canProcessInbound) {
          console.warn(
            "[WhatsApp Webhook] WHATSAPP_APP_SECRET is not set; ignoring inbound message(s).",
          );
        } else {
          const contactNameByWaId = new Map<string, string>();
          for (const contact of contacts) {
            const contactObj = contact as {
              wa_id?: unknown;
              profile?: { name?: unknown };
            };
            if (
              typeof contactObj.wa_id === "string" &&
              typeof contactObj.profile?.name === "string" &&
              contactObj.profile.name.trim()
            ) {
              contactNameByWaId.set(
                contactObj.wa_id,
                contactObj.profile.name.trim(),
              );
            }
          }

          for (const msg of messages) {
            const msgObj = msg as {
              id?: unknown;
              from?: unknown;
              type?: unknown;
              text?: { body?: unknown };
            };
            if (msgObj.type !== "text") continue;
            const bodyText =
              typeof msgObj.text?.body === "string" ? msgObj.text.body : "";
            const fromPhone =
              typeof msgObj.from === "string" ? msgObj.from.trim() : "";
            if (!fromPhone || !bodyText.trim()) continue;

            inboundMessages.push({
              phone: fromPhone,
              text: bodyText,
              externalMessageId:
                typeof msgObj.id === "string" && msgObj.id.trim()
                  ? msgObj.id.trim()
                  : undefined,
              profileName: contactNameByWaId.get(fromPhone),
            });
          }
        }
      }
    }
  }

  if (inboundMessages.length > 0) {
    after(async () => {
      for (const inbound of inboundMessages) {
        try {
          await handleIncomingWhatsAppMessage(inbound);
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : "Unknown error";
          console.error(
            `[WhatsApp Webhook] Failed to process inbound message: ${message}`,
          );
        }
      }
    });
  }

  return NextResponse.json({ ok: true, updated: updatedCount });
}
