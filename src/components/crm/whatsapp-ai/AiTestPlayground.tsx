"use client";

import { useEffect, useRef, useState } from "react";
import { ContactRound, LoaderCircle, MessagesSquare, RotateCcw, Send } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

// -----------------------------------------
// Types based on the shared API contract
// -----------------------------------------

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

interface ExtractedLead {
  name: string | null;
  destination: string | null;
  travelDates: string | null;
  numTravelers: number | null;
}

interface TestChatResponse {
  reply: string;
  modelUsed: string;
  packagesInjected: number;
  extractedLead: ExtractedLead;
}

interface AiTestPlaygroundProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  paused: boolean;
  onReset: () => void;
  onViewChat: () => void;
  preview: boolean;
  hasApiKey: boolean;
  modelId: string;
  activePackageCount: number;
  useDatabasePackages: boolean;
}

// -----------------------------------------
// API endpoint
// -----------------------------------------

const endpoint = "/api/whatsapp-ai/test";

// -----------------------------------------
// Quick test prompts
// -----------------------------------------

const quickPrompts = [
  {
    id: 1,
    label: "Meghalaya Package",
    message:
      "Hi, do you have any 5-day Meghalaya packages for 4 people in January?",
  },
  {
    id: 2,
    label: "Kerala Family Trip",
    message:
      "My name is Fidhin. I am looking for a Kerala family trip for 5 people in February.",
  },
  {
    id: 3,
    label: "Bali Honeymoon",
    message:
      "Hi, I need a Bali honeymoon package for 2 people in March.",
  },
];

// -----------------------------------------
// Temporary preview response
// -----------------------------------------

export function extractPreviewLead(history: ChatMessage[]): ExtractedLead {
  const customerMessages = history
      .filter((item) => item.role === "user")
      .map((item) => item.content);

  const conversation = customerMessages.join(" ");

  const destinationMatch = conversation.match(
    /\b(Meghalaya|Kerala|Bali|Kashmir|Manali|Dubai|Goa)\b/gi,
  );

  const dateMatch = conversation.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi,
  );

  const nameMatch = [...conversation.matchAll(/\bmy name is\s+([a-z]+)/gi)].at(-1);

  const travelersMatch = conversation.match(
    /(\d+)\s*(people|persons|adults|travelers|travellers)/i,
  );

  const destination = destinationMatch?.at(-1) ?? null;

  const travelDates = dateMatch?.at(-1) ?? null;

  const name = nameMatch?.[1] ?? null;

  const numTravelers = travelersMatch
    ? Number(travelersMatch[1])
    : null;

  return { name, destination, travelDates, numTravelers };
}

function generatePreviewResponse(
  messages: ChatMessage[],
  modelId: string,
  packageCount: number,
): TestChatResponse {
  const extractedLead = extractPreviewLead(messages);
  const { destination, travelDates, numTravelers } = extractedLead;
  let reply = "";

  if (!destination) {
    reply =
      "Hello! Welcome to Travel with Sonnet. Which destination are you planning to visit?";
  } else if (!numTravelers) {
    reply = `We would love to help you plan your ${destination} trip. How many people will be travelling?`;
  } else if (!travelDates) {
    reply = `Great! When are you planning to visit ${destination}?`;
  } else {
    reply = `We can help you plan a ${destination} trip for ${numTravelers} people in ${travelDates}. Could you please share your preferred budget and departure city?`;
  }

  return {
    reply,
    modelUsed: modelId,
    packagesInjected: packageCount,
    extractedLead,
  };
}

// -----------------------------------------
// Main component
// -----------------------------------------

export function AiTestPlayground({
  messages,
  setMessages,
  paused,
  onReset,
  onViewChat,
  preview,
  hasApiKey,
  modelId,
  activePackageCount,
  useDatabasePackages,
}: AiTestPlaygroundProps) {

  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [debugInfo, setDebugInfo] =
    useState<TestChatResponse | null>(null);

  const chatRef = useRef<HTMLDivElement>(null);

  const requestRef = useRef<AbortController | null>(null);

  // -----------------------------------------
  // Auto-scroll conversation
  // -----------------------------------------

  useEffect(() => {
    const container = chatRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, loading]);

  // Cancel requests when component unmounts.

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
    };
  }, []);

  // -----------------------------------------
  // Send customer message
  // -----------------------------------------

  async function handleSend() {
    const message = input.trim();

    if (!message || requestRef.current || paused) return;

    if (!preview && !hasApiKey) {
      setError(
        "OpenRouter API key is missing. Please configure it in Practical Settings.",
      );

      return;
    }

    const controller = new AbortController();

    requestRef.current = controller;

    const history = messages;

    const customerMessage: ChatMessage = {
      role: "user",
      content: message,
      ...(preview && { createdAt: new Date().toLocaleString() }),
    };

    setMessages([...history, customerMessage]);

    setInput("");
    setLoading(true);
    setError(null);

    try {
      let data: TestChatResponse;

      // Temporary frontend preview.

      if (preview) {
        await new Promise((resolve) => {
          setTimeout(resolve, 1000);
        });

        if (controller.signal.aborted) return;

        data = generatePreviewResponse(
          [...history, customerMessage],
          modelId,
          useDatabasePackages ? activePackageCount : 0,
        );
      } else {
        // Live API integration.

        const response = await fetch(endpoint, {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            message,
            history,
          }),

          signal: controller.signal,
        });

        const result = await response.json().catch(() => null);

        if (!response.ok) {
          const errorMessage =
            typeof result?.error === "string"
              ? result.error
              : result?.message;

          if (
            typeof errorMessage === "string" &&
            /api.?key|invalid.?key/i.test(errorMessage)
          ) {
            throw new Error(
              "OpenRouter API key is missing or invalid. Please check your AI settings.",
            );
          }

          if (response.status === 401) {
            throw new Error(
              "Authentication failed. Please check your login session.",
            );
          }

          if (response.status === 403) {
            throw new Error(
              "You do not have permission to access the playground.",
            );
          }

          if (response.status === 429) {
            throw new Error(
              "Too many requests. Please try again later.",
            );
          }

          throw new Error(
            "Unable to generate an AI reply. Please try again.",
          );
        }

        if (
          typeof result?.reply !== "string" ||
          typeof result?.modelUsed !== "string" ||
          typeof result?.packagesInjected !== "number" ||
          !result?.extractedLead
        ) {
          throw new Error(
            "The AI server returned an unexpected response.",
          );
        }

        data = result;
      }

      if (controller.signal.aborted) return;

      const aiMessage: ChatMessage = {
        role: "assistant",
        content: data.reply,
        ...(preview && { createdAt: new Date().toLocaleString() }),
      };

      setMessages((previous) => [
        ...previous,
        aiMessage,
      ]);

      setDebugInfo(data);
    } catch (err) {
      if (controller.signal.aborted) return;

      setMessages(history);
      setInput(message);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  // -----------------------------------------
  // Reset conversation
  // -----------------------------------------

  function handleReset() {
    requestRef.current?.abort();

    requestRef.current = null;

    setMessages([]);
    onReset();
    setInput("");
    setError(null);
    setDebugInfo(null);
    setLoading(false);
  }

  // -----------------------------------------
  // User interface
  // -----------------------------------------

  const lead = debugInfo?.extractedLead ?? (preview ? extractPreviewLead(messages) : null);
  const leadFields = [
    ["Customer name", lead?.name],
    ["Destination", lead?.destination],
    ["Travel dates", lead?.travelDates],
    ["Group size", lead?.numTravelers],
  ] as const;

  return (
    <div className="min-w-0 space-y-4 text-[var(--admin-text)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Test Chat Playground</h2>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)]"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Reset Test Chat
        </button>
      </div>

      <div className="rounded-xl bg-[var(--admin-accent-soft)] px-4 py-3 text-sm">
        <p className="font-semibold text-[var(--admin-accent-text)]">
          {preview ? "Preview mode" : "Testing saved AI settings"}
        </p>
        <p>No messages go to WhatsApp. {preview && "This tab keeps your chat until you reset it or close the tab."}</p>
        {paused && <p role="status" className="mt-2 font-semibold">Chat paused. Resume AI in the Conversations Monitor to continue.</p>}
        {preview && messages.length > 0 && (
          <button type="button" onClick={onViewChat} className="mt-2 font-semibold text-[var(--admin-primary)] underline underline-offset-2">
            View chat in Conversations Monitor
          </button>
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <Card className="min-w-0 gap-0 py-0 lg:col-span-2">
          <div className="space-y-2 p-3 sm:p-4">
            <h3 className="text-sm font-semibold">Quick test prompts</h3>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt.id}
                  type="button"
                  disabled={loading || paused}
                  onClick={() => {
                    setInput(prompt.message);
                    setError(null);
                  }}
                  className="min-h-10 rounded-full bg-[var(--admin-primary-soft)] px-3 py-2 text-xs font-semibold text-[var(--admin-primary)] hover:bg-[var(--admin-primary)] hover:text-white disabled:opacity-50"
                >
                  {prompt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={chatRef}
            role="log"
            aria-label="Test conversation"
            aria-live="polite"
            tabIndex={0}
            className="h-[clamp(16rem,45dvh,28rem)] space-y-3 overflow-y-auto bg-[var(--admin-surface-creme)] p-3 focus-visible:outline-offset-[-3px] sm:p-4"
          >
            {!messages.length && (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <MessagesSquare size={30} className="text-[var(--admin-primary)]" aria-hidden="true" />
                <h3 className="font-bold">Start a test conversation</h3>
                <p className="max-w-xs text-sm text-[var(--admin-text-muted)]">
                  Pick a prompt above or type a question as a customer.
                </p>
              </div>
            )}

            {messages.map((message, index) => {
              const customer = message.role === "user";
              return (
                <div
                  key={index}
                  className={`w-fit max-w-[90%] rounded-2xl px-3 py-2 shadow-sm sm:max-w-[82%] ${
                    customer
                      ? "ml-auto rounded-br-sm bg-[var(--admin-primary)] text-white"
                      : "rounded-bl-sm bg-[var(--admin-surface)]"
                  }`}
                >
                  <p className={`mb-1 text-xs font-semibold ${customer ? "text-white/85" : "text-[var(--admin-primary)]"}`}>
                    {customer ? "Customer" : "AI Assistant"}
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                    {message.content}
                  </p>
                </div>
              );
            })}

            {loading && (
              <div role="status" className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-sm bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-primary)]">
                <LoaderCircle size={16} aria-hidden="true" className="motion-safe:animate-spin" />
                AI Assistant is typing…
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="bg-[var(--admin-danger-bg)] p-3 text-sm text-[var(--admin-danger)]">
              {error}
            </p>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleSend();
            }}
            className="p-3 sm:p-4"
          >
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={input}
                disabled={loading || paused}
                aria-label="Customer message"
                placeholder="Type a message…"
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                className="min-w-0 flex-1 resize-none rounded-xl border border-[var(--admin-border)] p-3 text-base focus:outline-[var(--admin-primary)] disabled:opacity-50 sm:text-sm"
              />
              <button
                type="submit"
                aria-label={loading ? "Sending message" : "Send message"}
                disabled={paused || loading || !input.trim()}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--admin-primary)] px-3 font-semibold text-white hover:bg-[var(--admin-primary-hover)] disabled:opacity-50 sm:px-5"
              >
                <Send size={18} aria-hidden="true" />
                <span className="hidden sm:inline">{loading ? "Sending…" : "Send"}</span>
              </button>
            </div>
            <p className="mt-2 hidden text-xs text-[var(--admin-text-muted)] sm:block">
              Enter to send · Shift + Enter for a new line
            </p>
          </form>
        </Card>

        <aside aria-label="Test chat details" className="min-w-0">
          <Card>
            <CardContent className="space-y-4 px-3 sm:px-5">
              <h3 className="flex items-center gap-2 font-bold">
                <ContactRound size={18} className="text-[var(--admin-primary)]" aria-hidden="true" />
                Lead preview
              </h3>
              <dl className="space-y-3">
                {leadFields.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-[var(--admin-text-muted)]">{label}</dt>
                    <dd className="font-semibold [overflow-wrap:anywhere]">{value ?? "—"}</dd>
                  </div>
                ))}
              </dl>
              <dl className="space-y-2 rounded-xl bg-[var(--admin-primary-soft)] p-3 text-xs">
                <div>
                  <dt>Model used</dt>
                  <dd className="font-semibold text-[var(--admin-primary)] [overflow-wrap:anywhere]">
                    {debugInfo?.modelUsed ?? "—"}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-1">
                  <dt>Packages injected</dt>
                  <dd className="font-bold">{debugInfo?.packagesInjected ?? "—"}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-1">
                  <dt>Total messages</dt>
                  <dd className="font-bold">{messages.length}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
