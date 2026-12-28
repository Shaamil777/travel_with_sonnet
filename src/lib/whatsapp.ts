import type { MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { renderTemplatePreview } from "@/lib/crmConstants";
import type { buildQuoteMessage } from "@/lib/quoteWhatsApp";

export type WhatsAppMode = "LIVE" | "SANDBOX";

function isConfiguredEnv(val: string | undefined): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("your_")) return false;
  return true;
}

export function getWhatsAppMode(): WhatsAppMode {
  return isConfiguredEnv(process.env.WHATSAPP_PHONE_NUMBER_ID) &&
    isConfiguredEnv(process.env.WHATSAPP_ACCESS_TOKEN)
    ? "LIVE"
    : "SANDBOX";
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  return rawPhone.replace(/[^\d]/g, "");
}

export interface DispatchTemplateResult {
  ok: boolean;
  mode: WhatsAppMode;
  externalMessageId: string | null;
  deliveryStatus: MessageStatus;
  failureReason: string | null;
  messageContent: string;
}

export async function dispatchWhatsAppTemplate(params: {
  quoteMessage?: ReturnType<typeof buildQuoteMessage>;
  phone: string;
  templateName: string;
  leadName: string;
  destination?: string | null;
}): Promise<DispatchTemplateResult> {
  const mode = getWhatsAppMode();
  const messageContent =
    params.quoteMessage?.content ||
    renderTemplatePreview(params.templateName, {
      name: params.leadName,
      destination: params.destination,
    }) || `Template: ${params.templateName}`;

  const toPhone = normalizeWhatsAppPhone(params.phone);
  if (toPhone.length < 7) {
    return {
      ok: false,
      mode,
      externalMessageId: null,
      deliveryStatus: "FAILED",
      failureReason: "Invalid recipient phone number.",
      messageContent,
    };
  }

  if (mode === "SANDBOX") {
    const suffix = `${Date.now()}.${Math.floor(Math.random() * 10000)}`;
    return {
      ok: true,
      mode: "SANDBOX",
      externalMessageId: `wamid.sandbox.${suffix}`,
      deliveryStatus: "SENT",
      failureReason: null,
      messageContent,
    };
  }

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!.trim();
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    to: toPhone,
    type: "template",
    template: {
      name: params.templateName,
      language: { code: "en" },
      components: [
        {
          type: "body",
          parameters: (params.quoteMessage?.parameters ?? [
            params.leadName || "Traveller", params.destination || "your upcoming trip",
          ]).map((text) => ({ type: "text", text })),
        },
      ],
    },
  };

  let lastError = "Unknown Meta WhatsApp API error";

  // A lost response may still mean the provider accepted the proposal message.
  const attempts = params.quoteMessage ? 1 : 2;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        messages?: { id?: string }[];
        error?: { message?: string };
      };

      if (res.ok && data.messages?.[0]?.id) {
        return {
          ok: true,
          mode: "LIVE",
          externalMessageId: data.messages[0].id,
          deliveryStatus: "SENT",
          failureReason: null,
          messageContent,
        };
      }

      lastError = data.error?.message ?? `Meta API returned HTTP ${res.status}`;
      // Do not retry 4xx client/template errors
      if (res.status >= 400 && res.status < 500) {
        break;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error contacting Meta API";
    }
  }

  return {
    ok: false,
    mode: "LIVE",
    externalMessageId: null,
    deliveryStatus: "FAILED",
    failureReason: lastError,
    messageContent,
  };
}

export async function sendAndLogWhatsAppTemplate(params: {
  quoteMessage?: ReturnType<typeof buildQuoteMessage>;
  lead: {
    id: string;
    name: string;
    phone: string;
    destination: string | null;
    isOptedOut: boolean;
  };
  templateName: string;
  sentByUserId?: string | null;
  sentByLabel?: string;
  contextNote?: string;
}) {
  if (params.lead.isOptedOut) {
    throw new Error("Customer has opted out of WhatsApp messaging.");
  }

  const dispatch = await dispatchWhatsAppTemplate({
    quoteMessage: params.quoteMessage,
    phone: params.lead.phone,
    templateName: params.templateName,
    leadName: params.lead.name,
    destination: params.lead.destination,
  });

  const message = await prisma.whatsAppMessage.create({
    data: {
      leadId: params.lead.id,
      templateName: params.templateName,
      messageContent: dispatch.messageContent,
      externalMessageId: dispatch.externalMessageId,
      deliveryStatus: dispatch.deliveryStatus,
      failureReason: dispatch.failureReason,
      sentByUserId: params.sentByUserId ?? null,
    },
  });

  const modeTag = dispatch.mode === "SANDBOX" ? "Sandbox" : "Meta Cloud API";
  const prefix = params.contextNote ? `${params.contextNote}: ` : "";
  const description = dispatch.ok
    ? `${prefix}Sent WhatsApp template "${params.templateName}" (${modeTag}).`
    : `${prefix}Failed to send WhatsApp template "${params.templateName}" (${dispatch.failureReason}).`;

  const activity = await prisma.leadActivity.create({
    data: {
      leadId: params.lead.id,
      userId: params.sentByUserId ?? null,
      activityType: "WHATSAPP_SENT",
      description,
      metadata: {
        messageId: message.id,
        templateName: params.templateName,
        deliveryStatus: dispatch.deliveryStatus,
        mode: dispatch.mode,
      },
    },
    include: { user: { select: { name: true } } },
  });

  return { dispatch, message, activity };
}
