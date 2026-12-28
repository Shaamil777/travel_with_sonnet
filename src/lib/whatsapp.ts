import type { MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logLeadActivity } from "@/lib/leadActivity";
import { renderTemplatePreview } from "@/lib/crmConstants";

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
  phone: string;
  templateName: string;
  leadName: string;
  destination?: string | null;
}): Promise<DispatchTemplateResult> {
  const mode = getWhatsAppMode();
  const messageContent =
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
          parameters: [
            { type: "text", text: params.leadName || "Traveller" },
            { type: "text", text: params.destination || "your upcoming trip" },
          ],
        },
      ],
    },
  };

  let lastError = "Unknown Meta WhatsApp API error";

  for (let attempt = 1; attempt <= 2; attempt++) {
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
  lead: {
    id: string;
    name: string;
    phone: string;
    destination: string | null;
    isOptedOut: boolean;
  };
  templateName: string;
  sentByUserId?: string | null;
  claimedMessageId?: string;
  sentByLabel?: string;
  contextNote?: string;
}) {
  if (params.lead.isOptedOut) {
    throw new Error("Customer has opted out of WhatsApp messaging.");
  }

  const dispatch = await dispatchWhatsAppTemplate({
    phone: params.lead.phone,
    templateName: params.templateName,
    leadName: params.lead.name,
    destination: params.lead.destination,
  });

  const outcome = {
    messageContent: dispatch.messageContent,
    externalMessageId: dispatch.externalMessageId,
    deliveryStatus: dispatch.deliveryStatus,
    failureReason: dispatch.failureReason,
  };
  const message = params.claimedMessageId
    ? await prisma.whatsAppMessage.update({
        where: { id: params.claimedMessageId, leadId: params.lead.id },
        data: outcome,
      })
    : await prisma.whatsAppMessage.create({
        data: {
          ...outcome,
          leadId: params.lead.id,
          templateName: params.templateName,
          sentByUserId: params.sentByUserId ?? null,
        },
      });

  const modeTag = dispatch.mode === "SANDBOX" ? "Sandbox" : "Meta Cloud API";
  const prefix = params.contextNote ? `${params.contextNote}: ` : "";
  const description = dispatch.ok
    ? `${prefix}Sent WhatsApp template "${params.templateName}" (${modeTag}).`
    : `${prefix}Failed to send WhatsApp template "${params.templateName}" (${dispatch.failureReason}).`;

  const activity = await logLeadActivity({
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
  });

  return { dispatch, message, activity };
}
