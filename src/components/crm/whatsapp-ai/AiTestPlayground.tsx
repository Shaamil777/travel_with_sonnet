"use client";

import { useEffect, useRef, useState } from "react";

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

  return (
    <div className="space-y-6 bg-white text-black">
      {/* Playground Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">
            Test Chat Playground
          </h2>

          <p className="mt-1 text-sm">
            Test your AI assistant before enabling live
            WhatsApp auto-replies.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="border border-black px-4 py-2 text-sm font-bold hover:bg-black hover:text-white"
        >
          Reset Test Chat
        </button>
      </div>

      {/* Information Banner */}

      <div className="border border-dashed border-black p-4 text-sm">
        <p className="font-bold">
          {preview ? "Preview Mode" : "AI Testing Mode"}
        </p>

        <p className="mt-1">
          {preview
            ? "This test chat is saved in this browser tab until you reset it or close the tab."
            : "Testing the saved master prompt and AI configuration."}
        </p>

        <p className="mt-1">
          {paused ? "Test chat paused. Resume AI in the monitor to continue." : "No real WhatsApp messages will be sent."}
        </p>
        {preview && messages.length > 0 && (
          <button type="button" onClick={onViewChat} className="mt-3 font-bold underline">
            View {extractPreviewLead(messages).name ?? "test chat"} in Conversations Monitor
          </button>
        )}
      </div>

      {/* Main Layout */}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Side - Chat Window */}

        <div className="min-w-0 border border-black lg:col-span-2">
          {/* Quick Test Prompts */}

          <div className="space-y-3 border-b border-black p-4">
            <h3 className="text-sm font-bold">
              Quick Test Prompts
            </h3>

            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt.id}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setInput(prompt.message);
                    setError(null);
                  }}
                  className="border border-black px-3 py-2 text-xs font-medium hover:bg-black hover:text-white disabled:opacity-50"
                >
                  {prompt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Window */}

          <div
            ref={chatRef}
            role="log"
            aria-label="Test conversation"
            aria-live="polite"
            className="h-[420px] space-y-5 overflow-y-auto p-4"
          >
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <h3 className="text-lg font-bold">
                  Start a Test Conversation
                </h3>

                <p className="mt-2 max-w-sm text-sm">
                  Select a quick test prompt or enter a
                  customer enquiry below.
                </p>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] border border-black p-3 ${
                    message.role === "user"
                      ? "bg-black text-white"
                      : "bg-white text-black"
                  }`}
                >
                  <p className="mb-1 text-xs font-bold">
                    {message.role === "user"
                      ? "Customer"
                      : "AI Assistant"}
                  </p>

                  <p className="whitespace-pre-wrap break-words text-sm">
                    {message.content}
                  </p>
                </div>
              </div>
            ))}

            {/* AI Typing Indicator */}

            {loading && (
              <div className="flex justify-start">
                <div
                  role="status"
                  className="border border-black p-3 text-sm"
                >
                  AI Assistant is typing...
                </div>
              </div>
            )}
          </div>

          {/* Error Feedback */}

          {error && (
            <div
              role="alert"
              className="border-t border-black p-4 text-sm font-bold"
            >
              {error}
            </div>
          )}

          {/* Message Input */}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleSend();
            }}
            className="border-t border-black p-4"
          >
            <div className="flex items-end gap-3">
              <textarea
                rows={2}
                value={input}
                disabled={loading}
                aria-label="Customer message"
                placeholder="Type a customer message..."
                onChange={(event) => {
                  setInput(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                className="min-w-0 flex-1 resize-none border border-black p-3 text-sm disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={paused || loading || !input.trim()}
                className="bg-black px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                {loading ? "Sending..." : "Send"}
              </button>
            </div>

            <p className="mt-2 text-xs">
              Enter to send · Shift + Enter for a new line
            </p>
          </form>
        </div>

        {/* Right Side - Debug Information */}

        <aside className="min-w-0 space-y-5 border border-black p-5">
          <div>
            <h3 className="text-lg font-bold">
              AI Debug Information
            </h3>

            <p className="mt-1 text-xs">
              Details from the latest AI response.
            </p>
          </div>

          {/* Model Information */}

          <div className="border-t border-black pt-4">
            <p className="text-xs font-bold uppercase">
              Model Used
            </p>

            <p className="mt-2 break-all text-sm">
              {debugInfo?.modelUsed ?? "—"}
            </p>
          </div>

          {/* Package Information */}

          <div>
            <p className="text-xs font-bold uppercase">
              Packages Injected
            </p>

            <p className="mt-2 text-3xl font-bold">
              {debugInfo?.packagesInjected ?? "—"}
            </p>
          </div>

          {/* Extracted Lead Fields */}

          <div className="border-t border-black pt-5">
            <h4 className="mb-4 font-bold">
              Extracted Lead Fields
            </h4>

            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-bold">
                  Customer Name
                </dt>

                <dd className="mt-1 break-words">
                  {debugInfo?.extractedLead?.name ?? "—"}
                </dd>
              </div>

              <div>
                <dt className="font-bold">
                  Destination
                </dt>

                <dd className="mt-1 break-words">
                  {debugInfo?.extractedLead?.destination ?? "—"}
                </dd>
              </div>

              <div>
                <dt className="font-bold">
                  Travel Dates
                </dt>

                <dd className="mt-1 break-words">
                  {debugInfo?.extractedLead?.travelDates ?? "—"}
                </dd>
              </div>

              <div>
                <dt className="font-bold">
                  Group Size
                </dt>

                <dd className="mt-1">
                  {debugInfo?.extractedLead?.numTravelers ?? "—"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Conversation Statistics */}

          <div className="border-t border-black pt-4">
            <p className="text-xs font-bold uppercase">
              Total Messages
            </p>

            <p className="mt-2 text-2xl font-bold">
              {messages.length}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
