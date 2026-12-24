"use client";

import { useEffect, useState } from "react";
import {
  KeyRound,
  Bot,
  Database,
  Settings2,
  MessageSquare,
  MessagesSquare,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MasterPromptEditor } from "./MasterPromptEditor";
import { AiTestPlayground, type ChatMessage } from "./AiTestPlayground";
import { AiConversationsMonitor } from "./AiConversationsMonitor";
import {
  AiPracticalSettings,
  modelOptions,
  type PracticalSettings,
  type SettingsDraft,
} from "./AiPracticalSettings";

interface AiConfig extends PracticalSettings {
  isEnabled: boolean;
  hasApiKey: boolean;
  apiKeyMasked: string | null;
  masterPrompt: string;
}

interface AiSettingsResponse {
  config: AiConfig;
  activePackageCount: number;
}

const endpoint = "/api/whatsapp-ai/settings";
const preview = process.env.NEXT_PUBLIC_WHATSAPP_AI_PREVIEW !== "false";
const mockSettings: AiSettingsResponse = {
  config: {
    isEnabled: false,
    hasApiKey: true,
    apiKeyMasked: "sk-or-v1-••••••1234",
    modelId: "google/gemini-2.0-flash-001",
    masterPrompt: "",
    useDatabasePackages: true,
    autoCaptureLeads: true,
    pauseOnHumanReply: true,
    maxRepliesPerLeadPerDay: 15,
    temperature: 0.4,
    fallbackMessage: "Thank you for messaging Travel with Sonnet! A travel advisor will get back to you shortly.",
  },
  activePackageCount: 8,
};

const tabs = [
  {
    id: "settings",
    label: "Prompt & Practical Settings",
    shortLabel: "Settings",
    icon: Settings2,
  },
  {
    id: "playground",
    label: "Test Chat Playground",
    shortLabel: "Playground",
    icon: MessageSquare,
  },
  {
    id: "conversations",
    label: "AI Conversations Monitor",
    shortLabel: "Chats",
    icon: MessagesSquare,
  },
] as const;

function toDraft(config: AiConfig): SettingsDraft {
  const known = modelOptions.some((model) => model.id === config.modelId);
  return {
    apiKey: "",
    modelId: known ? config.modelId : "custom",
    customModelId: known ? "" : config.modelId,
    masterPrompt: config.masterPrompt,
    useDatabasePackages: config.useDatabasePackages,
    autoCaptureLeads: config.autoCaptureLeads,
    pauseOnHumanReply: config.pauseOnHumanReply,
    maxRepliesPerLeadPerDay: String(config.maxRepliesPerLeadPerDay),
    temperature: config.temperature,
    fallbackMessage: config.fallbackMessage,
  };
}

async function loadSettings(signal: AbortSignal): Promise<AiSettingsResponse> {
  if (preview) return mockSettings;
  const response = await fetch(endpoint, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load settings");
  return response.json();
}

type SettingsPatch = { isEnabled: boolean } | (PracticalSettings & {
  masterPrompt: string;
  openRouterApiKey?: string;
});

async function patchSettings(
  current: AiSettingsResponse,
  changes: SettingsPatch,
): Promise<AiSettingsResponse> {
  if (preview) {
    // Never store a raw key, even in the in-memory preview.
    if ("isEnabled" in changes) {
      return { ...current, config: { ...current.config, isEnabled: changes.isEnabled } };
    }
    const { openRouterApiKey, ...fields } = changes;
    return {
      ...current,
      config: {
        ...current.config,
        ...fields,
        ...(openRouterApiKey && { hasApiKey: true, apiKeyMasked: "••••••••" }),
      },
    };
  }

  const response = await fetch(endpoint, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  if (!response.ok) throw new Error("Failed to save settings");
  const data: AiSettingsResponse = await response.json();
  if (!data.config) throw new Error("Missing saved configuration");
  return { config: data.config, activePackageCount: data.activePackageCount ?? current.activePackageCount };
}

function readTestChat(key: string) {
  if (!preview || typeof window === "undefined") return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (Array.isArray(saved?.messages) && saved.messages.every((m: ChatMessage) =>
      (m?.role === "user" || m?.role === "assistant") &&
      typeof m.content === "string" && typeof m.createdAt === "string"
    )) {
      return { messages: saved.messages as ChatMessage[], paused: saved.paused === true };
    }
  } catch {
    // Storage may be blocked in private browsing.
  }
}

export function WhatsAppAiWorkspace({ adminId }: { adminId: string }) {
  const storageKey = `whatsapp-ai:preview:${adminId}`;
  const [initialChat] = useState(() => readTestChat(storageKey));
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(initialChat?.messages ?? []);
  const [testPaused, setTestPaused] = useState(initialChat?.paused ?? false);

  useEffect(() => {
    if (!preview) return;
    try {
      if (messages.length) {
        sessionStorage.setItem(storageKey, JSON.stringify({ messages, paused: testPaused }));
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      // The in-memory preview still works without browser storage.
    }
  }, [storageKey, messages, testPaused]);
  const [settings, setSettings] = useState<AiSettingsResponse | null>(null);
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("settings");
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [pending, setPending] = useState<"toggle" | "save" | null>(null);
  const [toggleFailed, setToggleFailed] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "failed">("idle");

  useEffect(() => {
    const controller = new AbortController();
    loadSettings(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setDraft(toDraft(data.config));
        setSettings(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, [retryCount]);

  async function handleToggle() {
    if (!settings || pending) return;
    setPending("toggle");
    setToggleFailed(false);
    try {
      // Updating auto-reply must not submit or discard unsaved form edits.
      setSettings(await patchSettings(settings, { isEnabled: !settings.config.isEnabled }));
    } catch {
      setToggleFailed(true);
    } finally {
      setPending(null);
    }
  }

  function updateDraft(changes: Partial<SettingsDraft>) {
    setDraft((previous) => previous && { ...previous, ...changes });
    setSaveStatus("idle");
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !settings || pending) return;
    const { apiKey, customModelId, modelId, maxRepliesPerLeadPerDay, ...fields } = draft;
    setPending("save");
    setSaveStatus("idle");
    try {
      const saved = await patchSettings(settings, {
        ...fields,
        modelId: modelId === "custom" ? customModelId.trim() : modelId,
        maxRepliesPerLeadPerDay: Number(maxRepliesPerLeadPerDay),
        ...(apiKey.trim() && { openRouterApiKey: apiKey.trim() }),
      });
      setDraft(toDraft(saved.config));
      setSettings(saved);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("failed");
    } finally {
      setPending(null);
    }
  }

  if (loadFailed) {
    return (
      <div role="alert" className="space-y-4 border border-black p-6">
        <p>Unable to load AI settings.</p>
        <button
          type="button"
          onClick={() => {
            setLoadFailed(false);
            setRetryCount((count) => count + 1);
          }}
          className="bg-black px-4 py-2 text-sm text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!settings || !draft) {
    return <p role="status" className="border border-black p-6 text-center">Loading AI settings...</p>;
  }

  const { config, activePackageCount } = settings;
  return (
    <div className="space-y-4">
      <Card>
  <CardContent className="flex flex-wrap items-center justify-between gap-4">
    <div className="min-w-0 flex-1">
      <h2 className="text-lg font-bold text-[var(--admin-text)]">
        AI Auto-Reply
      </h2>

      <p role="status" className="mt-1 text-sm text-gray-600">
        {pending === "toggle"
          ? "Updating..."
          : config.isEnabled
          ? "Automatic replies are enabled"
          : "Automatic replies are disabled"}
      </p>
    </div>

    <div className="flex items-center gap-3">
      <span
        className={`text-sm font-semibold ${
          config.isEnabled
            ? "text-[var(--admin-primary)]"
            : "text-gray-500"
        }`}
      >
        {config.isEnabled ? "ON" : "OFF"}
      </span>

      <button
        type="button"
        role="switch"
        aria-label="AI Auto-Reply"
        aria-checked={config.isEnabled}
        onClick={handleToggle}
        disabled={!!pending}
        className={`relative inline-flex h-7 w-14 shrink-0
          cursor-pointer items-center rounded-full
          transition-colors duration-300
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-[var(--admin-primary)]
          disabled:cursor-not-allowed disabled:opacity-50
          ${
            config.isEnabled
              ? "bg-[var(--admin-primary)]"
              : "bg-gray-300"
          }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full
            bg-white shadow-sm transition-transform duration-300
            ${
              config.isEnabled
                ? "translate-x-8"
                : "translate-x-1"
            }`}
        />
      </button>
    </div>
  </CardContent>
</Card>
      {toggleFailed && <p role="alert">Could not update auto-reply. Please try again.</p>}
      {preview && (
        <p className="text-xs">
          Preview only. Changes reset on refresh. Use a test key, not a real API key.
        </p>
      )}

     <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

  {/* OpenRouter Key Card */}
  <Card className="min-w-0 transition-shadow duration-300 hover:shadow-md">
    <CardContent className="space-y-3">

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--admin-surface-creme)]">
        <KeyRound
          size={20}
          className="text-[var(--admin-primary)]"
        />
      </div>

      <div>
        <p className="text-sm font-medium text-gray-500">
          OpenRouter Key
        </p>

        <div className="mt-2 flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              config.hasApiKey
                ? "bg-green-500"
                : "bg-red-500"
            }`}
          />

          <p
            className={`text-lg font-bold ${
              config.hasApiKey
                ? "text-green-700"
                : "text-red-700"
            }`}
          >
            {config.hasApiKey ? "Configured" : "Missing"}
          </p>
        </div>
      </div>

    </CardContent>
  </Card>

  {/* Active Model Card */}
  <Card className="min-w-0 transition-shadow duration-300 hover:shadow-md">
    <CardContent className="space-y-3">

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--admin-surface-creme)]">
        <Bot
          size={20}
          className="text-[var(--admin-primary)]"
        />
      </div>

      <div>
        <p className="text-sm font-medium text-gray-500">
          Active Model
        </p>

        <p className="mt-2 break-words text-lg font-bold text-[var(--admin-text)]">
          {modelOptions.find(
            (model) => model.id === config.modelId
          )?.name ?? config.modelId}
        </p>
      </div>

    </CardContent>
  </Card>

  {/* Synced Database Packages Card */}
  <Card className="min-w-0 transition-shadow duration-300 hover:shadow-md">
    <CardContent className="space-y-3">

      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--admin-surface-creme)]">
        <Database
          size={20}
          className="text-[var(--admin-primary)]"
        />
      </div>

      <div>
        <p className="text-sm font-medium text-gray-500">
          Synced DB Packages
        </p>

        <p className="mt-2 text-2xl font-bold text-[var(--admin-primary)]">
          {config.useDatabasePackages
            ? activePackageCount
            : "Sync off"}
        </p>
      </div>

    </CardContent>
  </Card>

</div>

     <div
  role="group"
  aria-label="WhatsApp AI sections"
  className="grid grid-cols-3 gap-1 rounded-2xl
    bg-[var(--admin-surface-creme)] p-1.5 sm:gap-2"
>
  {tabs.map((tab) => {
    const Icon = tab.icon;
    const isActive = activeTab === tab.id;

    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => {
          if (tab.id === "conversations") setSearch("");
          setActiveTab(tab.id);
        }}
        aria-pressed={isActive}
        aria-label={tab.label}
        className={`flex min-w-0 cursor-pointer
          flex-col items-center justify-center
          gap-1 rounded-xl px-1 py-3
          text-xs font-semibold
          transition-colors duration-200
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-[var(--admin-primary)]
          sm:flex-row sm:gap-2 sm:px-3 sm:text-sm
          ${
            isActive
              ? "bg-[var(--admin-primary)] text-white shadow-sm"
              : "text-[var(--admin-text)] hover:bg-white/70 hover:text-[var(--admin-primary)]"
          }`}
      >
        <Icon
          size={18}
          className="shrink-0"
          aria-hidden="true"
        />

        <span className="hidden lg:inline">
          {tab.label}
        </span>

        <span className="lg:hidden">
          {tab.shortLabel}
        </span>
      </button>
    );
  })}
</div>

      <div className="border border-black p-4 sm:p-6">
        {activeTab === "settings" && (
          <form onSubmit={handleSave} className="space-y-4">
            <fieldset disabled={pending === "save"} className="min-w-0 space-y-6">
              <MasterPromptEditor
                value={draft.masterPrompt}
                onChange={(masterPrompt) => updateDraft({ masterPrompt })}
              />
              <AiPracticalSettings
                draft={draft}
                hasApiKey={config.hasApiKey}
                apiKeyMasked={config.apiKeyMasked}
                onChange={updateDraft}
              />
            </fieldset>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <button
                type="submit"
                disabled={!!pending}
                className="bg-black px-5 py-3 font-bold text-white disabled:opacity-50"
              >
                {pending === "save" ? "Saving..." : "Save AI Settings"}
              </button>
              {saveStatus === "saved" && (
                <p role="status">{preview ? "Preview updated until refresh." : "AI settings saved."}</p>
              )}
              {saveStatus === "failed" && (
                <p role="alert">Could not save AI settings. Your edits are still here. Please retry.</p>
              )}
            </div>
          </form>
        )}
        <div hidden={activeTab !== "playground"}>
          <AiTestPlayground
            messages={messages}
            setMessages={setMessages}
            paused={preview && testPaused}
            onReset={() => setTestPaused(false)}
            onViewChat={() => {
              setSearch("");
              setActiveTab("conversations");
            }}
            preview={preview}
            hasApiKey={config.hasApiKey}
            modelId={config.modelId}
            activePackageCount={activePackageCount}
            useDatabasePackages={config.useDatabasePackages}
          />
        </div>
        <div hidden={activeTab !== "conversations"}>
          <AiConversationsMonitor
            search={search}
            setSearch={setSearch}
            preview={preview}
            testMessages={preview ? messages : []}
            testPaused={testPaused}
            onTestPause={setTestPaused}
          />
        </div>
      </div>
    </div>
  );
}
