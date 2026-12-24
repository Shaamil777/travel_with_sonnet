"use client";

import {
  CheckCheck,
  MessageCircle,
  MessageCircleOff,
  Send,
} from "lucide-react";
import {
  MESSAGE_STATUS_LABEL,
  WHATSAPP_TEMPLATES,
  renderTemplatePreview,
  type MessageStatusValue,
} from "@/lib/crmConstants";
import type { CrmLeadRecord, CrmWhatsAppMessageRecord } from "@/data/crm";
import type { WhatsAppMode } from "@/lib/whatsapp";
import { AdminSelect } from "@/components/admin/AdminSelect";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface LeadWhatsAppPanelProps {
  lead: Pick<CrmLeadRecord, "name" | "destination" | "isOptedOut">;
  messages: CrmWhatsAppMessageRecord[];
  selectedTemplate: string;
  onTemplateChange: (templateName: string) => void;
  onSendWhatsApp: () => void;
  onSimulateDelivery: (
    messageId: string,
    status: "DELIVERED" | "READ" | "FAILED",
  ) => void;
  whatsappMode: WhatsAppMode;
  busy: boolean;
}

const DELIVERY_BADGE_STYLE: Record<MessageStatusValue, string> = {
  SENT: "bg-[var(--admin-info-bg)] text-[var(--admin-info)]",
  DELIVERED: "bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]",
  READ: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  FAILED: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
};

export function LeadWhatsAppPanel({
  lead,
  messages,
  selectedTemplate,
  onTemplateChange,
  onSendWhatsApp,
  onSimulateDelivery,
  whatsappMode,
  busy,
}: LeadWhatsAppPanelProps) {
  return (
    <Card className="min-w-0 w-full overflow-visible">
      <CardHeader className="border-b border-[var(--admin-border)]">
        <CardTitle className="flex items-center gap-2">
          <MessageCircle
            className="h-4 w-4 text-[var(--admin-primary)]"
            aria-hidden="true"
          />
          WhatsApp Business Messaging
        </CardTitle>
        <CardDescription>
          Send Meta-approved templates and track delivery status
        </CardDescription>
        {whatsappMode === "LIVE" && (
          <CardAction>
            <span className="inline-flex items-center rounded-full bg-[var(--admin-success-bg)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--admin-success)]">
              Live API
            </span>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="space-y-5">
        {lead.isOptedOut ? (
          <div className="flex items-start gap-2.5 rounded-[var(--admin-radius-sm)] border border-[var(--admin-danger)]/40 bg-[var(--admin-danger-bg)] p-3.5 text-xs font-medium text-[var(--admin-danger)]">
            <MessageCircleOff
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Customer has opted out of WhatsApp messaging. Outbound template
              sending is disabled.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="wa-template"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]"
              >
                Select Approved Template
              </label>
              <AdminSelect
                id="wa-template"
                value={selectedTemplate}
                onChange={onTemplateChange}
                options={WHATSAPP_TEMPLATES.map((t) => ({
                  value: t.name,
                  label: `${t.label} (${t.name})`,
                }))}
              />
            </div>

            <div className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] border-l-4 border-l-[var(--admin-primary)] bg-[var(--admin-surface-creme)] p-3.5 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                Message Preview
              </p>
              <p className="mt-1.5 leading-relaxed text-[var(--admin-text)]">
                {renderTemplatePreview(selectedTemplate, {
                  name: lead.name,
                  destination: lead.destination,
                })}
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={onSendWhatsApp}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] bg-[var(--admin-primary)] px-4 py-2 text-xs font-semibold text-white shadow-[var(--admin-shadow-sm)] transition-colors hover:bg-[var(--admin-primary-hover)] disabled:opacity-40 sm:w-auto"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? "Sending..." : "Send WhatsApp Template"}
            </button>
          </div>
        )}

        {/* Message History */}
        <div className="space-y-3 border-t border-[var(--admin-border)] pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Message History ({messages.length})
          </p>

          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-[var(--admin-radius-sm)] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg)] px-4 py-6 text-center">
              <MessageCircle
                className="h-5 w-5 text-[var(--admin-text-muted)]"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold text-[var(--admin-text)]">
                No WhatsApp messages yet
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                Sent templates and delivery updates will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {messages.map((m) => (
                <li
                  key={m.id}
                  className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-border)] bg-[var(--admin-bg)] p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="max-w-full break-all rounded bg-[var(--admin-surface-creme)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--admin-text)]">
                      {m.templateName}
                    </code>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${DELIVERY_BADGE_STYLE[m.deliveryStatus]}`}
                    >
                      <CheckCheck className="h-3 w-3" aria-hidden="true" />
                      {MESSAGE_STATUS_LABEL[m.deliveryStatus]}
                    </span>
                  </div>

                  <p className="mt-2 break-words leading-relaxed text-[var(--admin-text)]">
                    {m.messageContent}
                  </p>

                  <p className="mt-2 text-[11px] text-[var(--admin-text-muted)]">
                    Sent by{" "}
                    <strong className="font-semibold text-[var(--admin-text)]">
                      {m.sentByUserName}
                    </strong>{" "}
                    · {m.sentAt}
                  </p>

                  {m.failureReason && (
                    <p className="mt-2 rounded-[var(--admin-radius-sm)] bg-[var(--admin-danger-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--admin-danger)]">
                      Failure: {m.failureReason}
                    </p>
                  )}

                  {whatsappMode === "SANDBOX" &&
                    (m.deliveryStatus === "SENT" ||
                      m.deliveryStatus === "DELIVERED") && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {m.deliveryStatus === "SENT" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onSimulateDelivery(m.id, "DELIVERED")}
                            className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--admin-accent-text)] transition-colors hover:bg-[var(--admin-accent)]/30 disabled:opacity-40"
                          >
                            Simulate Delivered
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onSimulateDelivery(m.id, "READ")}
                          className="rounded-[var(--admin-radius-sm)] border border-[var(--admin-success)]/40 bg-[var(--admin-success-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--admin-success)] transition-colors hover:border-[var(--admin-success)] disabled:opacity-40"
                        >
                          Simulate Read
                        </button>
                      </div>
                    )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
