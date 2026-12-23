"use client";

import { useState } from "react";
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
    <div className="space-y-4">

      <div>
        <h2 className="text-lg font-bold">
          Master Prompt Studio
        </h2>

        <p className="mt-1 text-sm">
          Define how your AI assistant communicates with customers.
        </p>
      </div>
      {/* Prompt Presets */}
<div className="space-y-2">
  <h3 className="text-sm font-bold">
    Starter Presets
  </h3>

  <div className="flex flex-wrap gap-2">
    {promptPresets.map((preset) => (
      <button
        key={preset.id}
        type="button"
        onClick={() => handlePresetSelect(preset.prompt)}
        className="border border-black px-3 py-2 text-xs font-bold hover:bg-black hover:text-white"
      >
        {preset.title}
      </button>
    ))}
  </div>
</div>

      <div className="space-y-2">
        <label
          htmlFor="masterPrompt"
          className="block text-sm font-bold"
        >
          Master System Prompt
        </label>

        <textarea
          id="masterPrompt"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter instructions for your AI assistant..."
          rows={10}
          className="w-full resize-y border border-black p-3 text-sm"
        />

        <p className="text-right text-xs">
          {value.length} characters
        </p>
      </div>

      <div className="space-y-2 border border-black p-4">
        <h3 className="text-sm font-bold">
          Prompt Writing Tips
        </h3>

        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Define the assistant&apos;s personality and tone.</li>
          <li>Explain how to greet customers.</li>
          <li>Never invent package prices.</li>
          <li>Specify when to transfer to a human advisor.</li>
        </ul>
      </div>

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
    </div>
  );
}
