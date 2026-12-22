"use client";

import { useState } from "react";

interface LeadAiPauseToggleProps {
  leadId: string;
  initialPaused: boolean;
  preview?: boolean;
  onStatusChange?: (paused: boolean) => void;
}

const endpoint = "/api/whatsapp-ai/conversations";

export function LeadAiPauseToggle({
  leadId,
  initialPaused,
  preview = process.env.NEXT_PUBLIC_WHATSAPP_AI_PREVIEW !== "false",
  onStatusChange,
}: LeadAiPauseToggleProps) {
  const [paused, setPaused] = useState(initialPaused);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    if (loading || !leadId) return;

    const nextPaused = !paused;

    setLoading(true);
    setError(null);

    try {
      let updatedPaused: boolean;

      if (preview) {
        updatedPaused = nextPaused;
      } else {
        const response = await fetch(endpoint, {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            leadId,
            aiAutoReplyPaused: nextPaused,
          }),
        });

        if (response.status === 403) {
          throw new Error(
            "You do not have permission to update this lead.",
          );
        }

        if (!response.ok) {
          throw new Error(
            "Unable to update AI status. Please try again.",
          );
        }

        const data = await response.json();

        if (
          data.leadId !== leadId ||
          typeof data.aiAutoReplyPaused !== "boolean"
        ) {
          throw new Error("Invalid response from the server.");
        }

        updatedPaused = data.aiAutoReplyPaused;
      }

      setPaused(updatedPaused);

      onStatusChange?.(updatedPaused);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update AI status.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* AI Status */}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">
          WhatsApp AI
        </span>

        <span
          role="status"
          className={`border border-black px-3 py-1 text-xs font-bold ${
            paused
              ? "bg-white text-black"
              : "bg-black text-white"
          }`}
        >
          {paused ? "Paused" : "Active"}
        </span>

        {preview && (
          <span className="text-xs">
            Preview
          </span>
        )}
      </div>

      {/* Pause / Resume Button */}

      <button
        type="button"
        onClick={handleToggle}
        disabled={loading || !leadId}
        className={`border border-black px-4 py-2 text-sm font-bold disabled:opacity-50 ${
          paused
            ? "bg-black text-white"
            : "bg-white text-black hover:bg-black hover:text-white"
        }`}
      >
        {loading
          ? "Updating..."
          : paused
            ? "Resume AI"
            : "Pause AI (Human Takeover)"}
      </button>

      {/* Status Description */}

      <p className="text-xs">
        {paused
          ? "AI replies are paused for this lead."
          : "AI replies are allowed for this lead when globally enabled."}
      </p>

      {/* Error Feedback */}

      {error && (
        <p
          role="alert"
          className="text-xs font-bold"
        >
          {error}
        </p>
      )}
    </div>
  );
}