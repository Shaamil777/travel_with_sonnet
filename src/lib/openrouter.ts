const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_REFERER = "https://travelsonnet.com";
const APP_TITLE = "Travel with Sonnet CRM";
const REQUEST_TIMEOUT_MS = 20_000;
const OPENROUTER_KEY_PREFIX = "sk-or-v1-";
const MASK_DOTS = "••••••";
const MIN_SECRET_LENGTH_TO_REVEAL = 12;

export interface OpenRouterMessage {
  role: "user" | "assistant";
  content: string;
}

export interface CallOpenRouterParams {
  apiKey: string | null | undefined;
  modelId: string;
  systemPrompt: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
}

export type CallOpenRouterResult =
  | { ok: true; content: string; modelUsed: string }
  | { ok: false; error: string };

interface OpenRouterResponseBody {
  model?: unknown;
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
  error?: {
    message?: unknown;
  };
}

function sanitizeError(message: string, apiKey: string): string {
  if (!apiKey) return message;
  return message.split(apiKey).join("[REDACTED]");
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function extractApiError(rawBody: string, status: number): string {
  if (rawBody) {
    try {
      const parsed = JSON.parse(rawBody) as OpenRouterResponseBody;
      if (
        typeof parsed?.error?.message === "string" &&
        parsed.error.message.trim()
      ) {
        return `OpenRouter error (${status}): ${parsed.error.message.trim()}`;
      }
    } catch {
      // Fall through to status-based error message.
    }
  }
  return `OpenRouter request failed with status ${status}.`;
}

export async function callOpenRouter({
  apiKey,
  modelId,
  systemPrompt,
  messages,
  temperature,
  maxTokens = 500,
}: CallOpenRouterParams): Promise<CallOpenRouterResult> {
  const trimmedKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!trimmedKey) {
    return { ok: false, error: "Missing OpenRouter API key." };
  }

  const trimmedModelId = typeof modelId === "string" ? modelId.trim() : "";
  if (!trimmedModelId) {
    return { ok: false, error: "Missing OpenRouter model ID." };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const body: Record<string, unknown> = {
      model: trimmedModelId,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      ],
      max_tokens: maxTokens,
    };

    if (temperature !== undefined) {
      body.temperature = temperature;
    }

    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${trimmedKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXTAUTH_URL || DEFAULT_REFERER,
        "X-Title": APP_TITLE,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const rawBody = await response.text();

    if (!response.ok) {
      return {
        ok: false,
        error: sanitizeError(
          extractApiError(rawBody, response.status),
          trimmedKey
        ),
      };
    }

    let parsed: OpenRouterResponseBody;
    try {
      parsed = JSON.parse(rawBody) as OpenRouterResponseBody;
    } catch {
      return { ok: false, error: "OpenRouter returned invalid JSON." };
    }

    const content = parsed?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      return { ok: false, error: "OpenRouter returned empty content." };
    }

    const modelUsed =
      typeof parsed?.model === "string" && parsed.model.trim()
        ? parsed.model
        : trimmedModelId;

    return {
      ok: true,
      content,
      modelUsed,
    };
  } catch (error: unknown) {
    if (isAbortError(error)) {
      return {
        ok: false,
        error: "OpenRouter request timed out after 20 seconds.",
      };
    }

    const message =
      error instanceof Error && error.message
        ? error.message
        : "Unexpected error calling OpenRouter.";

    return {
      ok: false,
      error: sanitizeError(message, trimmedKey),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function maskApiKey(key: string | null): string {
  if (key === null) {
    return "";
  }

  const trimmed = key.trim();
  if (!trimmed) {
    return "";
  }

  if (trimmed.startsWith(OPENROUTER_KEY_PREFIX)) {
    const secret = trimmed.slice(OPENROUTER_KEY_PREFIX.length);
    if (secret.length < MIN_SECRET_LENGTH_TO_REVEAL) {
      return MASK_DOTS;
    }
    return `${OPENROUTER_KEY_PREFIX}${MASK_DOTS}${trimmed.slice(-4)}`;
  }

  if (trimmed.length < MIN_SECRET_LENGTH_TO_REVEAL) {
    return MASK_DOTS;
  }

  return `${MASK_DOTS}${trimmed.slice(-4)}`;
}
