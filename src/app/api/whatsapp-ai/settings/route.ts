import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { WhatsAppAiConfig } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCrmAdmin } from "@/lib/crmAuth";
import { maskApiKey } from "@/lib/openrouter";
import {
  buildPackageCatalogContext,
  getOrCreateAiConfig,
} from "@/lib/whatsappAiEngine";

const settingsPatchSchema = z.object({
  isEnabled: z.boolean().optional(),
  openRouterApiKey: z.string().trim().max(500).optional(),
  clearApiKey: z.boolean().optional(),
  modelId: z.string().trim().min(1).max(200).optional(),
  masterPrompt: z.string().trim().min(1).max(10_000).optional(),
  useDatabasePackages: z.boolean().optional(),
  autoCaptureLeads: z.boolean().optional(),
  pauseOnHumanReply: z.boolean().optional(),
  maxRepliesPerLeadPerDay: z.number().int().min(1).max(100).optional(),
  temperature: z.number().min(0).max(1).optional(),
  fallbackMessage: z.string().trim().min(1).max(2_000).optional(),
});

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

function serializeAiConfig(config: WhatsAppAiConfig) {
  const savedKey = config.openRouterApiKey?.trim() || null;
  const envKey = process.env.OPENROUTER_API_KEY?.trim() || null;
  const effectiveKey = savedKey || envKey;

  return {
    isEnabled: config.isEnabled,
    hasApiKey: Boolean(effectiveKey),
    apiKeyMasked: maskApiKey(effectiveKey),
    usingEnvKey: !savedKey && Boolean(envKey),
    modelId: config.modelId,
    masterPrompt: config.masterPrompt,
    useDatabasePackages: config.useDatabasePackages,
    autoCaptureLeads: config.autoCaptureLeads,
    pauseOnHumanReply: config.pauseOnHumanReply,
    maxRepliesPerLeadPerDay: config.maxRepliesPerLeadPerDay,
    temperature: config.temperature,
    fallbackMessage: config.fallbackMessage,
    updatedAt: formatKolkataTimestamp(config.updatedAt),
  };
}

export async function GET() {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const [config, catalog] = await Promise.all([
    getOrCreateAiConfig(),
    buildPackageCatalogContext(),
  ]);

  return NextResponse.json({
    config: serializeAiConfig(config),
    activePackageCount: catalog.count,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireCrmAdmin();
  if (!auth.authorized) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = settingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        fieldErrors: formatZodErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  await getOrCreateAiConfig();

  const data = parsed.data;
  const updateData: {
    isEnabled?: boolean;
    openRouterApiKey?: string | null;
    modelId?: string;
    masterPrompt?: string;
    useDatabasePackages?: boolean;
    autoCaptureLeads?: boolean;
    pauseOnHumanReply?: boolean;
    maxRepliesPerLeadPerDay?: number;
    temperature?: number;
    fallbackMessage?: string;
    updatedByUserId: string;
  } = {
    updatedByUserId: auth.user.id,
  };

  if (data.isEnabled !== undefined) updateData.isEnabled = data.isEnabled;
  if (data.clearApiKey === true) {
    updateData.openRouterApiKey = null;
  } else if (
    typeof data.openRouterApiKey === "string" &&
    data.openRouterApiKey.length > 0
  ) {
    updateData.openRouterApiKey = data.openRouterApiKey;
  }
  if (data.modelId !== undefined) updateData.modelId = data.modelId;
  if (data.masterPrompt !== undefined) updateData.masterPrompt = data.masterPrompt;
  if (data.useDatabasePackages !== undefined) {
    updateData.useDatabasePackages = data.useDatabasePackages;
  }
  if (data.autoCaptureLeads !== undefined) {
    updateData.autoCaptureLeads = data.autoCaptureLeads;
  }
  if (data.pauseOnHumanReply !== undefined) {
    updateData.pauseOnHumanReply = data.pauseOnHumanReply;
  }
  if (data.maxRepliesPerLeadPerDay !== undefined) {
    updateData.maxRepliesPerLeadPerDay = data.maxRepliesPerLeadPerDay;
  }
  if (data.temperature !== undefined) updateData.temperature = data.temperature;
  if (data.fallbackMessage !== undefined) {
    updateData.fallbackMessage = data.fallbackMessage;
  }

  const updated = await prisma.whatsAppAiConfig.update({
    where: { id: "default" },
    data: updateData,
  });

  revalidatePath("/crm/whatsapp-ai");

  return NextResponse.json({
    config: serializeAiConfig(updated),
  });
}
