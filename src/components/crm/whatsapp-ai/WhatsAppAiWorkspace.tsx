"use client";

import { useEffect, useState } from "react";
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
  { id: "settings", label: "Prompt & Practical Settings" },
  { id: "playground", label: "Test Chat Playground" },
  { id: "conversations", label: "AI Conversations Monitor" },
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
      <div className="flex flex-wrap items-center justify-between gap-4 border border-black p-4">
        <div>
          <h2 className="text-lg font-bold">AI Auto-Reply</h2>
          <p className="text-sm" role="status">
            {pending === "toggle" ? "Updating..." : config.isEnabled ? "AI is enabled" : "AI is disabled"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          disabled={!!pending}
          aria-label="AI Auto-Reply"
          aria-pressed={config.isEnabled}
          className={`border border-black px-6 py-2 font-bold disabled:opacity-50 ${
            config.isEnabled ? "bg-black text-white" : "bg-white text-black"
          }`}
        >
          {config.isEnabled ? "ON" : "OFF"}
        </button>
      </div>
      {toggleFailed && <p role="alert">Could not update auto-reply. Please try again.</p>}
      {preview && (
        <p className="text-xs">
          Preview only. Changes reset on refresh. Use a test key, not a real API key.
        </p>
      )}

      <dl className="grid gap-4 md:grid-cols-3">
        {[
          ["OpenRouter Key", config.hasApiKey ? "Configured" : "Missing"],
          ["Active Model", config.modelId],
          ["Synced DB Packages", config.useDatabasePackages ? String(activePackageCount) : "Sync off"],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 border border-black p-4">
            <dt className="text-xs font-bold uppercase">{label}</dt>
            <dd className="mt-2 break-all text-sm">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id === "conversations") setSearch("");
              setActiveTab(tab.id);
            }}
            aria-pressed={activeTab === tab.id}
            className={`border border-black px-4 py-2 text-sm font-bold ${
              activeTab === tab.id ? "bg-black text-white" : "bg-white text-black"
            }`}
          >
            {tab.label}
          </button>
        ))}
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
