"use client";

import Link from "next/link";
import { ChevronDown, RefreshCw, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import {
  useEffect,
  useState,
} from "react";

import { LeadAiPauseToggle } from "./LeadAiPauseToggle";
import { extractPreviewLead, type ChatMessage as TestMessage } from "./AiTestPlayground";

const testId = "playground";
const actionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] disabled:opacity-50";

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
          className={actionClass}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[var(--admin-surface-creme)] p-3 sm:p-4">
      <h4 className="mb-4 font-bold">
        Conversation History
      </h4>

      {messages.length === 0 && (
        <p className="text-sm">
          No messages available.
        </p>
      )}

      <div role="region" aria-label="Chat messages" tabIndex={0} className="max-h-[min(55dvh,26rem)] space-y-3 overflow-y-auto p-1">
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
              className={`max-w-[90%] rounded-2xl px-3 py-2 shadow-sm [overflow-wrap:anywhere] sm:max-w-[80%] ${
                message.senderType === "AI"
                  ? "rounded-br-sm bg-[var(--admin-primary)] text-white"
                  : message.senderType === "STAFF"
                    ? "rounded-br-sm bg-[var(--admin-accent-soft)] text-[var(--admin-text)]"
                    : "rounded-bl-sm bg-[var(--admin-surface)]"
              }`}
            >
              <p className="mb-1 text-xs font-bold">
                {senderLabels[message.senderType]}
              </p>

              <p className="whitespace-pre-wrap break-words text-sm">
                {message.messageText}
              </p>

              <p className="mt-2 text-xs opacity-80">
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
      thread.phone.includes(searchValue.replace(/^\+/, "").replace(/[\s()-]/g, "") || searchValue)
    );
  });

  // -----------------------------------------
  // Main UI
  // -----------------------------------------

  return (
    <div className="min-w-0 space-y-4 text-[var(--admin-text)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">AI Conversations Monitor</h2>
        <button type="button" disabled={loading} onClick={handleRefresh} className={actionClass}>
          <RefreshCw size={16} aria-hidden="true" className={loading ? "motion-safe:animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {preview && (
        <p className="rounded-xl bg-[var(--admin-accent-soft)] px-4 py-3 text-sm">
          <strong className="text-[var(--admin-accent-text)]">Preview mode. </strong>
          Changes to these chats are temporary and won’t affect customers.
        </p>
      )}

      <div className="space-y-2">
        <dl className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--admin-surface-creme)] py-3 text-center">
          {[
            ["Total chats", totalChats, "text-[var(--admin-primary)]"],
            ["AI active", activeChats, "text-[var(--admin-success)]"],
            ["AI paused", pausedChats, "text-[var(--admin-accent-text)]"],
          ].map(([label, count, color]) => (
            <div key={label} className="flex flex-col justify-between">
              <dt className="text-xs font-medium sm:text-sm">{label}</dt>
              <dd className={`text-xl font-bold tabular-nums ${color}`}>{count}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-5 text-[var(--admin-text-muted)]">
          Counts show each lead’s settings. Automatic replies also require the master switch to be on.
        </p>
      </div>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
        <input
          type="search"
          placeholder="Name or phone"
          aria-label="Search conversations by name or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] pl-10 pr-2 text-base focus:outline-[var(--admin-primary)] sm:text-sm"
        />
      </div>

      {loading && <p role="status" className="p-4 text-center text-sm">Loading conversations…</p>}
      {error && (
        <div role="alert" className="rounded-xl bg-[var(--admin-danger-bg)] p-4 text-sm text-[var(--admin-danger)]">
          <p>{error}</p>
          <button type="button" onClick={handleRefresh} className={actionClass}>Retry</button>
        </div>
      )}

      {!loading && !error && !filteredThreads.length && (
        <div role="status" className="rounded-xl bg-[var(--admin-surface-creme)] p-5 text-center">
          <h3 className="font-semibold">No conversations found</h3>
          <p className="mt-1 text-sm">
            {search ? "Try another name or phone number." : "WhatsApp conversations will appear here."}
          </p>
          {search && (
            <button type="button" className={actionClass} onClick={() => setSearch("")}>Clear search</button>
          )}
        </div>
      )}

      {!loading && !error && filteredThreads.map((thread) => {
        const isOpen = selectedPhone === thread.phone;
        const isTest = preview && thread.phone === testId;
        const { leadId, aiAutoReplyPaused: paused } = thread;
        const name = thread.leadName || "Unknown customer";

        return (
          <article key={thread.phone} aria-label={name}>
            <Card className={isOpen ? "gap-0 border-[var(--admin-primary)] pb-0" : ""}>
              <CardContent className="space-y-3 px-3 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--admin-primary-soft)] font-bold text-[var(--admin-primary)]">
                      {name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <h3 className="font-bold">{name}</h3>
                      <p className="text-xs text-[var(--admin-text-muted)]">
                        {isTest ? "Test Chat Playground" : `+${thread.phone}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-2 text-xs text-[var(--admin-text-muted)] sm:flex-col sm:text-right">
                    <span>{thread.messageCount} {thread.messageCount === 1 ? "message" : "messages"}</span>
                    <span>{thread.lastMessageAt}</span>
                  </div>
                </div>
                {isTest && (
                  <p className="text-xs text-[var(--admin-text-muted)]">
                    Destination: {lead.destination ?? "—"} · Travel dates: {lead.travelDates ?? "—"} · Travelers: {lead.numTravelers ?? "—"}
                  </p>
                )}

                <div className="border-l-2 border-[var(--admin-accent)] pl-3">
                  <p className="text-xs font-semibold text-[var(--admin-primary)]">{senderLabels[thread.lastSenderType]}</p>
                  <p className="mt-1 line-clamp-2 [overflow-wrap:anywhere]">{thread.lastMessage}</p>
                </div>

                <div className="flex flex-wrap items-start justify-between gap-3 border-t border-[var(--admin-border)] pt-3">
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setSelectedPhone(isOpen ? null : thread.phone)}
                      className={actionClass + " bg-[var(--admin-primary-soft)]"}
                    >
                      {isOpen ? "Close Chat" : "View Chat"}
                      <ChevronDown size={16} aria-hidden="true" className={isOpen ? "rotate-180" : ""} />
                    </button>
                    {leadId && !preview && (
                      <Link href={`/crm/leads/${encodeURIComponent(leadId)}`} className={actionClass}>
                        View Lead
                      </Link>
                    )}
                    {leadId && preview && !isTest && (
                      <button type="button" disabled title="Available with real CRM leads" className={actionClass}>
                        View Lead
                      </button>
                    )}
                  </div>

                  {leadId ? (
                    <div
                      className={`w-full text-[var(--admin-text-muted)] sm:w-auto sm:max-w-xs
                        [&_[role=status]]:rounded-full [&_[role=status]]:border-transparent
                        [&_button]:min-h-11 [&_button]:w-full [&_button]:rounded-lg [&_button]:border-transparent
                        [&_button]:bg-[var(--admin-primary)] [&_button]:text-white [&_button:hover]:bg-[var(--admin-primary-hover)]
                        [&_[role=alert]]:text-[var(--admin-danger)] ${
                          paused
                            ? "[&_[role=status]]:bg-[var(--admin-accent-soft)] [&_[role=status]]:text-[var(--admin-accent-text)]"
                            : "[&_[role=status]]:bg-[var(--admin-success-bg)] [&_[role=status]]:text-[var(--admin-success)]"
                        }`}
                    >
                      <LeadAiPauseToggle
                        key={`${leadId}-${paused}`}
                        leadId={leadId}
                        initialPaused={paused}
                        preview={preview}
                        onStatusChange={(updated) => {
                          if (isTest) return onTestPause(updated);
                          handleStatusChange(leadId, updated);
                        }}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--admin-text-muted)]">No CRM lead linked.</p>
                  )}
                </div>
              </CardContent>

              {isOpen && (
                <ConversationHistory
                  testHistory={isTest ? testHistory : undefined}
                  key={`${thread.phone}-${refreshCount}`}
                  phone={thread.phone}
                  preview={preview}
                />
              )}
            </Card>
          </article>
        );
      })}
    </div>
  );
}
