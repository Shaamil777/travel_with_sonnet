"use client";

import { useState } from "react";
import { Check, Lightbulb, PenLine } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

interface MasterPromptEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const promptPresets = [
  {
    id: "friendly",
    title: "Friendly Travel Advisor",
    prompt: `You are a friendly travel advisor at Travel with Sonnet.
Greet customers warmly and communicate in simple language.
Ask about their destination, travel dates, group size and budget.
Recommend suitable packages using available package information.
Never invent prices or availability.
Offer human assistance when necessary.`,
  },
  {
    id: "concise",
    title: "Concise Quick-Quote Assistant",
    prompt: `You are a professional travel quotation assistant.
Keep responses short, clear and relevant.
Collect destination, travel dates and group size.
Provide package prices only from verified information.
Avoid unnecessary explanations.
Transfer complex enquiries to a human advisor.`,
  },
  {
    id: "luxury",
    title: "Luxury Curated Concierge",
    prompt: `You are a premium travel concierge at Travel with Sonnet.
Communicate with elegance and professionalism.
Understand the customer's travel preferences and expectations.
Recommend personalized experiences and premium accommodations.
Never invent prices or promise unverified availability.
Offer assistance from a dedicated travel advisor when needed.`,
  },
];

export function MasterPromptEditor({
  value,
  onChange,
}: MasterPromptEditorProps) {
  const [pendingPreset, setPendingPreset] = useState<string | null>(null);

  function handlePresetSelect(prompt: string) {
    if (value.trim() !== "") {
      setPendingPreset(prompt);
      return;
    }
    onChange(prompt);
  }

  return (
    <Card className="min-w-0">
      <CardContent className="space-y-5 px-3 sm:px-5">
        <div>
          <h2 className="flex items-center gap-3 text-lg font-bold">
            <span className="rounded-lg bg-[var(--admin-accent-soft)] p-2 text-[var(--admin-primary)]">
              <PenLine size={18} aria-hidden="true" />
            </span>
            Master Prompt Studio
          </h2>
          <p className="mt-2 text-sm text-[var(--admin-text-muted)]">
            Choose a starting point or write your own instructions for WhatsApp replies.
          </p>
        </div>

        <div role="group" aria-labelledby="presetHeading" className="space-y-2">
          <h3 id="presetHeading" className="font-semibold">Starter presets</h3>
          <div className="flex flex-wrap gap-2">
            {promptPresets.map((preset) => {
              const matches = value === preset.prompt;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={matches}
                  onClick={() => handlePresetSelect(preset.prompt)}
                  className={`inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--admin-primary)] ${
                    matches
                      ? "border-[var(--admin-primary)] bg-[var(--admin-primary)] text-white"
                      : "border-[var(--admin-border)] bg-[var(--admin-surface-creme)] text-[var(--admin-primary)] hover:border-[var(--admin-primary)] hover:bg-[var(--admin-primary-soft)]"
                  }`}
                >
                  {matches && <Check size={16} className="shrink-0" aria-hidden="true" />}
                  <span>{preset.title}</span>
                  {matches && <span className="sr-only">Current prompt</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <div className="min-w-0 space-y-2 xl:col-span-2">
            <label htmlFor="masterPrompt" className="block font-semibold">
              Master System Prompt
            </label>
            <textarea
              id="masterPrompt"
              aria-describedby="promptCount"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder="Greet the customer warmly. Ask where they want to go and when they plan to travel."
              rows={10}
              className="block w-full resize-y rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 text-base leading-relaxed focus:border-[var(--admin-primary)] focus:ring-2 focus:ring-[var(--admin-primary-soft)] focus:outline-none sm:text-sm sm:leading-relaxed"
            />
            <p id="promptCount" className="text-right text-xs tabular-nums text-[var(--admin-text-muted)]">
              {value.length.toLocaleString("en-IN")} {value.length === 1 ? "character" : "characters"}
            </p>
          </div>

          <aside className="self-start rounded-xl bg-[var(--admin-accent-soft)] p-4">
            <h3 className="flex items-center gap-2 font-semibold text-[var(--admin-accent-text)]">
              <Lightbulb size={18} aria-hidden="true" />
              Prompt writing tips
            </h3>
            <ul className="mt-3 list-disc space-y-2 pl-4 leading-relaxed marker:text-[var(--admin-accent-text)]">
              <li>Describe the tone you want and give an example greeting.</li>
              <li>Ask for travel dates, group size and budget.</li>
              <li>Quote only verified prices and availability.</li>
              <li>Say when to hand the chat to a human advisor.</li>
            </ul>
          </aside>
        </div>
      </CardContent>

      <ConfirmModal
        open={pendingPreset !== null}
        title="Replace Master Prompt?"
        message="This will replace your current master prompt text with the selected preset."
        confirmLabel="Replace Prompt"
        onCancel={() => setPendingPreset(null)}
        onConfirm={() => {
          if (pendingPreset !== null) {
            onChange(pendingPreset);
          }
          setPendingPreset(null);
        }}
      />
    </Card>
  );
}
