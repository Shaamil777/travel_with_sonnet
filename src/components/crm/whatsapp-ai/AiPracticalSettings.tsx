import { useState } from "react";
import { Eye, EyeOff, SlidersHorizontal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { AdminSelect } from "@/components/admin/AdminSelect";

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

const fieldClass =
  "block min-h-11 w-full min-w-0 rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-base font-normal text-[var(--admin-text)] focus:border-[var(--admin-primary)] focus:ring-2 focus:ring-[var(--admin-primary-soft)] focus:outline-none sm:text-sm";
const selectClass =
  "min-w-0 [&>button]:min-h-11 [&>button]:text-sm [&>ul]:min-w-0 [&_li_button]:min-h-10 [&_span]:whitespace-normal [&_span]:break-words";
const hintClass = "block text-xs font-normal leading-5 text-[var(--admin-text-muted)]";

const modelChoices = [
  ...modelOptions.map(({ id, name }) => ({ value: id, label: name })),
  { value: "custom", label: "Custom Model ID" },
];

export function AiPracticalSettings({
  draft,
  hasApiKey,
  apiKeyMasked,
  onChange,
}: AiPracticalSettingsProps) {
  const [showKey, setShowKey] = useState(false);
  const VisibilityIcon = showKey ? EyeOff : Eye;

  return (
    <Card className="min-w-0 overflow-visible">
      <CardContent className="space-y-5 px-3 sm:px-5">
        <h2 className="flex items-center gap-3 text-lg font-bold">
          <span className="rounded-lg bg-[var(--admin-accent-soft)] p-2 text-[var(--admin-primary)]">
            <SlidersHorizontal size={18} aria-hidden="true" />
          </span>
          AI Practical Settings
        </h2>

        <div className="space-y-2">
          <label htmlFor="apiKey" className="font-semibold">
            OpenRouter API Key
          </label>
          <div className="flex items-stretch rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] focus-within:border-[var(--admin-primary)] focus-within:ring-2 focus-within:ring-[var(--admin-primary-soft)]">
            <input
              id="apiKey"
              type={showKey ? "text" : "password"}
              value={draft.apiKey}
              onChange={(event) => onChange({ apiKey: event.target.value })}
              placeholder={hasApiKey ? "New key" : "Enter API key"}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="apiKeyHint"
              className="min-h-11 min-w-0 flex-1 px-3 text-base outline-none sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              aria-controls="apiKey"
              className="flex min-w-11 items-center justify-center gap-2 rounded-r-[var(--admin-radius-sm)] px-3 font-semibold text-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)] focus-visible:outline-2"
            >
              <VisibilityIcon size={18} aria-hidden="true" />
              <span className="hidden sm:inline">{showKey ? "Hide" : "Show"}</span>
            </button>
          </div>
          <p id="apiKeyHint" className={hintClass}>
            {hasApiKey ? (
              <>
                Saved key: <span className="break-all">{apiKeyMasked || "Configured"}</span>.
                Leave blank to keep this key.
              </>
            ) : "No API key saved."}
          </p>
        </div>

        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <label htmlFor="modelId" className="block font-semibold">AI Model</label>
            <AdminSelect
              id="modelId"
              ariaLabel="AI Model"
              className={selectClass}
              value={draft.modelId}
              onChange={(value) => onChange({ modelId: value })}
              options={modelChoices}
            />
            {draft.modelId === "custom" && (
              <label className="block space-y-2 font-semibold">
                <span>Custom Model ID</span>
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
          </div>
          <div className="min-w-0 space-y-2">
            <label htmlFor="temperature" className="block font-semibold">Response Creativity</label>
            <AdminSelect
              id="temperature"
              ariaLabel="Response Creativity"
              className={selectClass}
              value={String(draft.temperature)}
              onChange={(value) => onChange({ temperature: Number(value) })}
              options={[
                { value: "0.2", label: "Focused (0.2)" },
                { value: "0.4", label: "Balanced (0.4)" },
                { value: "0.7", label: "Friendly (0.7)" },
              ]}
            />
          </div>
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-2 font-semibold">Chat automation</legend>
          <div className="divide-y divide-[var(--admin-border)] rounded-xl bg-[var(--admin-surface-creme)]">
            {automationOptions.map(({ field, label }) => (
              <label key={field} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-3">
                <input
                  type="checkbox"
                  checked={draft[field]}
                  onChange={(event) => onChange({ [field]: event.target.checked })}
                  className="size-5 shrink-0 accent-[var(--admin-primary)]"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block space-y-2 font-semibold">
          <span>Max AI Replies Per Lead / Day</span>
          <input
            type="number"
            min={1}
            max={50}
            step={1}
            required
            value={draft.maxRepliesPerLeadPerDay}
            onChange={(event) => onChange({ maxRepliesPerLeadPerDay: event.target.value })}
            className={fieldClass + " sm:max-w-40"}
          />
          <span className={hintClass}>Choose 1 to 50 replies per day.</span>
        </label>

        <label className="block space-y-2 font-semibold">
          <span>Fallback Message</span>
          <textarea
            rows={3}
            value={draft.fallbackMessage}
            onChange={(event) => onChange({ fallbackMessage: event.target.value })}
            className={fieldClass}
          />
          <span className={hintClass}>Sent when OpenRouter is unavailable.</span>
        </label>
      </CardContent>
    </Card>
  );
}
