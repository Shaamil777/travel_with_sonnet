import { useState } from "react";

export interface PracticalSettings {
  modelId: string;
  useDatabasePackages: boolean;
  autoCaptureLeads: boolean;
  pauseOnHumanReply: boolean;
  maxRepliesPerLeadPerDay: number;
  temperature: number;
  fallbackMessage: string;
}

export interface SettingsDraft extends Omit<PracticalSettings, "maxRepliesPerLeadPerDay"> {
  maxRepliesPerLeadPerDay: string;
  customModelId: string;
  apiKey: string;
  masterPrompt: string;
}

interface AiPracticalSettingsProps {
  draft: SettingsDraft;
  hasApiKey: boolean;
  apiKeyMasked: string | null;
  onChange: (changes: Partial<SettingsDraft>) => void;
}

export const modelOptions = [
  { id: "google/gemini-2.0-flash-001", name: "Google Gemini 2.0 Flash" },
  { id: "openai/gpt-4o-mini", name: "OpenAI GPT-4o Mini" },
  { id: "anthropic/claude-3.5-haiku", name: "Claude 3.5 Haiku" },
  { id: "meta-llama/llama-3.3-70b-instruct", name: "Meta Llama 3.3 70B" },
];

const automationOptions = [
  { field: "useDatabasePackages", label: "Use Live Database Packages" },
  { field: "autoCaptureLeads", label: "Auto-Capture New Leads from WhatsApp Chat" },
  { field: "pauseOnHumanReply", label: "Pause AI When Human Staff Replies" },
] as const;

const fieldClass = "mt-2 block w-full border border-black bg-white p-3 text-sm font-normal";

export function AiPracticalSettings({
  draft,
  hasApiKey,
  apiKeyMasked,
  onChange,
}: AiPracticalSettingsProps) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="space-y-6 border border-black p-4 sm:p-6">
      <h2 className="text-lg font-bold">AI Practical Settings</h2>

      <div className="space-y-2">
        <label htmlFor="apiKey" className="block text-sm font-bold">
          OpenRouter API Key
        </label>
        <div className="flex gap-2">
          <input
            id="apiKey"
            type={showKey ? "text" : "password"}
            value={draft.apiKey}
            onChange={(event) => onChange({ apiKey: event.target.value })}
            placeholder="Enter a new API key"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 border border-black p-3 text-sm"
          />
          <button
            type="button"
            onClick={() => setShowKey(!showKey)}
            aria-pressed={showKey}
            className="border border-black px-4 text-sm font-bold"
          >
            {showKey ? "Hide" : "Show"}
          </button>
        </div>
        <p className="text-xs">
          Saved key: {hasApiKey ? apiKeyMasked || "Configured" : "Not configured"}.
          Leave blank to keep the existing API key.
        </p>
      </div>

      <label className="block text-sm font-bold">
        AI Model
        <select
          id="modelId"
          value={draft.modelId}
          onChange={(event) => onChange({ modelId: event.target.value })}
          className={fieldClass}
        >
          {modelOptions.map((model) => (
            <option key={model.id} value={model.id}>{model.name}</option>
          ))}
          <option value="custom">Custom Model ID</option>
        </select>
      </label>

      {draft.modelId === "custom" && (
        <label className="block text-sm font-bold">
          Custom Model ID
          <input
            id="customModel"
            required
            pattern=".*\S.*"
            title="Enter a model ID, for example provider/model-name."
            value={draft.customModelId}
            onChange={(event) => onChange({ customModelId: event.target.value })}
            placeholder="provider/model-name"
            className={fieldClass}
          />
        </label>
      )}

      <fieldset className="space-y-3 border-t border-black pt-4">
        <legend className="pr-3 text-sm font-bold">Chat automation</legend>
        {automationOptions.map(({ field, label }) => (
          <label key={field} className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={draft[field]}
              onChange={(event) => onChange({ [field]: event.target.checked })}
              className="mt-0.5 size-4 shrink-0 accent-black"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          Max AI Replies Per Lead / Day
          <input
            type="number"
            min={1}
            max={50}
            step={1}
            required
            value={draft.maxRepliesPerLeadPerDay}
            onChange={(event) => onChange({ maxRepliesPerLeadPerDay: event.target.value })}
            className={fieldClass}
          />
          <span className="mt-2 block text-xs font-normal">Choose 1–50 replies per day.</span>
        </label>
        <label className="block text-sm font-bold">
          Response Creativity
          <select
            value={draft.temperature}
            onChange={(event) => onChange({ temperature: Number(event.target.value) })}
            className={fieldClass}
          >
            <option value="0.2">Focused (0.2)</option>
            <option value="0.4">Balanced (0.4)</option>
            <option value="0.7">Friendly (0.7)</option>
          </select>
        </label>
      </div>

      <label className="block text-sm font-bold">
        Fallback Message
        <textarea
          rows={3}
          value={draft.fallbackMessage}
          onChange={(event) => onChange({ fallbackMessage: event.target.value })}
          className={fieldClass}
        />
        <span className="mt-2 block text-xs font-normal">
          Sent when OpenRouter is unavailable.
        </span>
      </label>
    </div>
  );
}
