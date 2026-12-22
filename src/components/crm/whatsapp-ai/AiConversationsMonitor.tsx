"use client";

import Link from "next/link";

import {
  useEffect,
  useState,
} from "react";

import { LeadAiPauseToggle } from "./LeadAiPauseToggle";
import { extractPreviewLead, type ChatMessage as TestMessage } from "./AiTestPlayground";

const testId = "playground";

// -----------------------------------------
// Types
// -----------------------------------------

type SenderType = "CUSTOMER" | "AI" | "STAFF";

interface ConversationThread {
  phone: string;
  leadId: string | null;
  leadName: string | null;
  aiAutoReplyPaused: boolean;
  lastMessage: string;
  lastSenderType: SenderType;
  lastMessageAt: string;
  messageCount: number;
}

interface ChatMessage {
  id: string;
  senderType: SenderType;
  messageText: string;
  createdAt: string;
}

interface AiConversationsMonitorProps {
  search: string;
  setSearch: (search: string) => void;
  preview: boolean;
  testMessages: TestMessage[];
  testPaused: boolean;
  onTestPause: (paused: boolean) => void;
}

// -----------------------------------------
// API endpoint
// -----------------------------------------

const endpoint = "/api/whatsapp-ai/conversations";

// -----------------------------------------
// Preview conversations
// -----------------------------------------

const mockThreads: ConversationThread[] = [
  {
    phone: "919845011223",
    leadId: "preview-lead-1",
    leadName: "Aarav Sharma",
    aiAutoReplyPaused: false,
    lastMessage:
      "Yes! We have Meghalaya packages available.",
    lastSenderType: "AI",
    lastMessageAt: "2026-12-22 10:45",
    messageCount: 4,
  },

  {
    phone: "919876543210",
    leadId: "preview-lead-2",
    leadName: "Priya Nair",
    aiAutoReplyPaused: true,
    lastMessage:
      "I will share the updated itinerary shortly.",
    lastSenderType: "STAFF",
    lastMessageAt: "2026-12-22 10:30",
    messageCount: 3,
  },

  {
    phone: "919567812345",
    leadId: "preview-lead-3",
    leadName: "Rahul Kumar",
    aiAutoReplyPaused: false,
    lastMessage:
      "Can you include flight tickets?",
    lastSenderType: "CUSTOMER",
    lastMessageAt: "2026-12-22 09:50",
    messageCount: 3,
  },
];

// -----------------------------------------
// Preview message history
// -----------------------------------------

const mockMessages: Record<string, ChatMessage[]> = {
  "919845011223": [
    {
      id: "1",
      senderType: "CUSTOMER",
      messageText: "Hi, I need a travel package.",
      createdAt: "10:40 AM",
    },
    {
      id: "2",
      senderType: "AI",
      messageText:
        "Welcome to Travel with Sonnet! Which destination are you interested in?",
      createdAt: "10:41 AM",
    },
    {
      id: "3",
      senderType: "CUSTOMER",
      messageText:
        "I am interested in Meghalaya for 4 people.",
      createdAt: "10:43 AM",
    },
    {
      id: "4",
      senderType: "AI",
      messageText:
        "Yes! We have Meghalaya packages available.",
      createdAt: "10:45 AM",
    },
  ],

  "919876543210": [
    {
      id: "5",
      senderType: "CUSTOMER",
      messageText:
        "Can I speak with a travel advisor?",
      createdAt: "10:25 AM",
    },
    {
      id: "6",
      senderType: "AI",
      messageText:
        "Certainly! Our travel advisor will assist you.",
      createdAt: "10:26 AM",
    },
    {
      id: "7",
      senderType: "STAFF",
      messageText:
        "I will share the updated itinerary shortly.",
      createdAt: "10:30 AM",
    },
  ],

  "919567812345": [
    {
      id: "8",
      senderType: "CUSTOMER",
      messageText:
        "Do you have Bali honeymoon packages?",
      createdAt: "09:45 AM",
    },
    {
      id: "9",
      senderType: "AI",
      messageText:
        "We can help you plan a Bali honeymoon trip.",
      createdAt: "09:47 AM",
    },
    {
      id: "10",
      senderType: "CUSTOMER",
      messageText:
        "Can you include flight tickets?",
      createdAt: "09:50 AM",
    },
  ],
};

// -----------------------------------------
// Sender labels
// -----------------------------------------

const senderLabels: Record<SenderType, string> = {
  CUSTOMER: "Customer",
  AI: "AI Assistant",
  STAFF: "Staff",
};

// -----------------------------------------
// Conversation history component
// -----------------------------------------

function ConversationHistory({
  testHistory,
  phone,
  preview,
}: {
  testHistory?: ChatMessage[];
  phone: string;
  preview: boolean;
}) {
  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      try {
        let history: ChatMessage[];

        if (preview) {
          history = testHistory ?? mockMessages[phone] ?? [];
        } else {
          const response = await fetch(
            `${endpoint}?phone=${encodeURIComponent(phone)}`,
            {
              cache: "no-store",
              signal: controller.signal,
            },
          );

          if (!response.ok) {
            throw new Error(
              "Unable to load conversation history.",
            );
          }

          const data = await response.json();

          if (!Array.isArray(data.messages)) {
            throw new Error(
              "Message history is unavailable from the API.",
            );
          }

          history = data.messages;
        }

        if (!controller.signal.aborted) {
          setMessages(history);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "Could not load message history. Please retry.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [phone, preview, retry, testHistory]);

  if (loading) {
    return (
      <p className="p-4 text-sm" role="status">
        Loading conversation...
      </p>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 p-4">
        <p role="alert" className="text-sm">
          {error}
        </p>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setLoading(true);
            setRetry((current) => current + 1);
          }}
          className="border border-black px-3 py-2 text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-black p-4">
      <h4 className="mb-4 font-bold">
        Conversation History
      </h4>

      {messages.length === 0 && (
        <p className="text-sm">
          No messages available.
        </p>
      )}

      <div className="max-h-[400px] space-y-4 overflow-y-auto">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.senderType === "CUSTOMER"
                ? "justify-start"
                : "justify-end"
            }`}
          >
            <div
              className={`max-w-[85%] border border-black p-3 ${
                message.senderType === "AI"
                  ? "bg-black text-white"
                  : message.senderType === "STAFF"
                    ? "border-dashed bg-white text-black"
                    : "bg-white text-black"
              }`}
            >
              <p className="mb-1 text-xs font-bold">
                {senderLabels[message.senderType]}
              </p>

              <p className="whitespace-pre-wrap break-words text-sm">
                {message.messageText}
              </p>

              <p className="mt-2 text-xs">
                {message.createdAt}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// -----------------------------------------
// Main Conversations Monitor
// -----------------------------------------

export function AiConversationsMonitor({
  search,
  setSearch,
  testMessages,
  testPaused,
  onTestPause,
  preview,
}: AiConversationsMonitorProps) {
  const [savedThreads, setThreads] = useState<
    ConversationThread[]
  >(() => (preview ? mockThreads : []));

  const [loading, setLoading] = useState(!preview);

  const [error, setError] =
    useState<string | null>(null);

  const [selectedPhone, setSelectedPhone] =
    useState<string | null>(null);

  const [refreshCount, setRefreshCount] =
    useState(0);


  // -----------------------------------------
  // Load conversations
  // -----------------------------------------

  useEffect(() => {
    if (preview) return;

    const controller = new AbortController();

    async function loadConversations() {
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 403) {
          throw new Error(
            "Admin permission is required.",
          );
        }

        if (!response.ok) {
          throw new Error(
            "Unable to load conversations.",
          );
        }

        const data = await response.json();

        if (!Array.isArray(data.threads)) {
          throw new Error(
            "Invalid conversations response.",
          );
        }

        if (!controller.signal.aborted) {
          setThreads(data.threads);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load conversations.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadConversations();

    return () => controller.abort();
  }, [preview, refreshCount]);

  // -----------------------------------------
  // Refresh conversations
  // -----------------------------------------

  function handleRefresh() {
    setError(null);

    if (!preview) {
      setLoading(true);
    }

    setRefreshCount((current) => current + 1);
  }

  // -----------------------------------------
  // Update individual lead status
  // -----------------------------------------

  function handleStatusChange(
    leadId: string,
    paused: boolean,
  ) {
    setThreads((previous) =>
      previous.map((thread) =>
        thread.leadId === leadId
          ? {
              ...thread,
              aiAutoReplyPaused: paused,
            }
          : thread,
      ),
    );
  }

  // -----------------------------------------
  // Conversation statistics
  // -----------------------------------------

  const testHistory: ChatMessage[] = preview ? testMessages.map((message, index) => ({
    id: `test-${index}`,
    senderType: message.role === "user" ? "CUSTOMER" : "AI",
    messageText: message.content,
    createdAt: message.createdAt ?? "",
  })) : [];
  const last = testHistory.at(-1);
  const lead = extractPreviewLead(preview ? testMessages : []);
  const threads: ConversationThread[] = last ? [{
    phone: testId,
    leadId: testId,
    leadName: lead.name ?? "Test customer",
    aiAutoReplyPaused: testPaused,
    lastMessage: last.messageText,
    lastSenderType: last.senderType,
    lastMessageAt: last.createdAt,
    messageCount: testHistory.length,
  }, ...savedThreads] : savedThreads;

  const totalChats = threads.length;

  const activeChats = threads.filter(
    (thread) => !thread.aiAutoReplyPaused,
  ).length;

  const pausedChats = threads.filter(
    (thread) => thread.aiAutoReplyPaused,
  ).length;

  // -----------------------------------------
  // Search conversations
  // -----------------------------------------

  const searchValue = search.trim().toLowerCase();

  const filteredThreads = threads.filter((thread) => {
    const name = thread.leadName?.toLowerCase() ?? "";

    return (
      name.includes(searchValue) ||
      thread.phone.includes(searchValue)
    );
  });

  // -----------------------------------------
  // Main UI
  // -----------------------------------------

  return (
    <div className="space-y-6 bg-white text-black">
      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">
            AI Conversations Monitor
          </h2>

          <p className="mt-1 text-sm">
            Monitor WhatsApp conversations and manage
            human takeover.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleRefresh}
          className="border border-black px-4 py-2 text-sm font-bold hover:bg-black hover:text-white disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Preview Notice */}

      {preview && (
        <div className="border border-dashed border-black p-4 text-sm">
          <p className="font-bold">
            Preview Mode
          </p>

          <p className="mt-1">
            Sample conversations are displayed.
            Changes are temporary and do not affect
            real customers.
          </p>
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-black p-5">
          <p className="text-xs font-bold uppercase">
            Total Chats
          </p>

          <p className="mt-2 text-3xl font-bold">
            {totalChats}
          </p>
        </div>

        <div className="border border-black p-5">
          <p className="text-xs font-bold uppercase">
            AI Active
          </p>

          <p className="mt-2 text-3xl font-bold">
            {activeChats}
          </p>
        </div>

        <div className="border border-black p-5">
          <p className="text-xs font-bold uppercase">
            AI Paused
          </p>

          <p className="mt-2 text-3xl font-bold">
            {pausedChats}
          </p>
        </div>
      </div>

      <p className="text-xs">
        Status counts reflect individual lead settings.
        The global AI switch also controls automatic replies.
      </p>

      {/* Search */}

      <input
        type="search"
        placeholder="Search customer name or phone number..."
        aria-label="Search conversations"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
        className="w-full border border-black px-4 py-3 text-sm"
      />

      {/* Loading State */}

      {loading && (
        <div
          role="status"
          className="border border-black p-6 text-center"
        >
          Loading conversations...
        </div>
      )}

      {/* Error State */}

      {error && (
        <div
          role="alert"
          className="space-y-3 border border-black p-5"
        >
          <p className="text-sm font-bold">
            {error}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            className="bg-black px-4 py-2 text-sm text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}

      {!loading &&
        !error &&
        filteredThreads.length === 0 && (
          <div className="border border-black p-8 text-center">
            <h3 className="font-bold">
              No conversations found
            </h3>

            <p className="mt-2 text-sm">
              {search
                ? "Try another name or phone number."
                : "WhatsApp conversations will appear here."}
            </p>
          </div>
        )}

      {/* Conversation List */}

      {!loading && !error && (
        <div className="space-y-4">
          {filteredThreads.map((thread) => {
            const isOpen =
              selectedPhone === thread.phone;

            const leadId = thread.leadId;
            const isTest = preview && thread.phone === testId;

            return (
              <article
                key={thread.phone}
                className="border border-black"
              >
                <div className="space-y-4 p-5">
                  {/* Customer Details */}

                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold">
                        {thread.leadName ??
                          "Unknown Customer"}
                      </h3>

                      <p className="mt-1 text-sm">
                        {isTest ? "Test Chat Playground · Preview only" : `+${thread.phone}`}
                      </p>
                      {isTest && (
                        <p className="mt-2 text-sm">
                          Destination: {lead.destination ?? "—"} · Travel dates: {lead.travelDates ?? "—"} · Travelers: {lead.numTravelers ?? "—"}
                        </p>
                      )}
                    </div>

                    <div className="text-sm sm:text-right">
                      <p className="font-bold">
                        {thread.messageCount} Messages
                      </p>

                      <p className="mt-1 text-xs">
                        {thread.lastMessageAt}
                      </p>
                    </div>
                  </div>

                  {/* Last Message */}

                  <div className="border-l-2 border-black pl-3">
                    <p className="text-xs font-bold">
                      {senderLabels[thread.lastSenderType]}
                    </p>

                    <p className="mt-1 line-clamp-2 break-words text-sm">
                      {thread.lastMessage}
                    </p>
                  </div>

                  {/* Actions */}

                  <div className="flex flex-wrap items-start justify-between gap-5 border-t border-black pt-4">
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => {
                          setSelectedPhone(
                            isOpen ? null : thread.phone,
                          );
                        }}
                        className="border border-black px-4 py-2 text-sm font-bold hover:bg-black hover:text-white"
                      >
                        {isOpen
                          ? "Close Chat"
                          : "View Chat"}
                      </button>

                      {leadId && !preview && (
                        <Link
                          href={`/crm/leads/${encodeURIComponent(leadId)}`}
                          className="border border-black px-4 py-2 text-sm font-bold hover:bg-black hover:text-white"
                        >
                          View Lead
                        </Link>
                      )}

                      {leadId && preview && !isTest && (
                        <button
                          type="button"
                          disabled
                          title="Available with real CRM leads"
                          className="border border-black px-4 py-2 text-sm opacity-40"
                        >
                          View Lead
                        </button>
                      )}
                    </div>

                    {/* Individual AI Toggle */}

                    {leadId ? (
                      <LeadAiPauseToggle
                        key={`${leadId}-${thread.aiAutoReplyPaused}`}
                        leadId={leadId}
                        initialPaused={
                          thread.aiAutoReplyPaused
                        }
                        preview={preview}
                        onStatusChange={(paused) => {
                          if (isTest) return onTestPause(paused);
                          handleStatusChange(
                            leadId,
                            paused,
                          );
                        }}
                      />
                    ) : (
                      <p className="text-sm">
                        No CRM lead linked.
                      </p>
                    )}
                  </div>
                </div>

                {/* Expandable Message History */}

                {isOpen && (
                  <ConversationHistory
                    testHistory={isTest ? testHistory : undefined}
                    key={`${thread.phone}-${refreshCount}`}
                    phone={thread.phone}
                    preview={preview}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
