"use client";

import { useEffect, useRef, useState } from "react";
import type { CrmActivityRecord, CrmWhatsAppMessageRecord } from "@/data/crm";
import type { Quote } from "@prisma/client";
import { Copy, ExternalLink, FileText, Plus, Trash2 } from "lucide-react";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isQuoteExpired } from "@/lib/quotes";
import { QUOTE_TEMPLATE } from "@/lib/quoteWhatsApp";
import { CreateQuoteModal } from "./CreateQuoteModal";

type QuoteItem = Pick<Quote,
  "id" | "token" | "title" | "destination" | "travelersCount" | "totalAmount" | "status"
> & { validUntil: string };

const badgeColors = {
  DRAFT: "bg-[var(--admin-surface-creme)] text-[var(--admin-text-muted)]",
  SENT: "bg-[var(--admin-info-bg)] text-[var(--admin-info)]",
  ACCEPTED: "bg-[var(--admin-success-bg)] text-[var(--admin-success)]",
  EXPIRED: "bg-[var(--admin-danger-bg)] text-[var(--admin-danger)]",
} satisfies Record<Quote["status"], string>;

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const date = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});

type CardProps = {
  quote: QuoteItem;
  onDelete: () => void;
  onSend: () => void;
  sending: boolean;
  busy: boolean;
};

function QuoteCard({ quote, onDelete, onSend, sending, busy }: CardProps) {
  const [copyMessage, setCopyMessage] = useState("");
  const path = "/quotes/" + encodeURIComponent(quote.token);
  const validUntil = new Date(quote.validUntil);
  const status = isQuoteExpired({ status: quote.status, validUntil }) ? "EXPIRED" : quote.status;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setCopyMessage("Link copied.");
    } catch {
      setCopyMessage("Clipboard unavailable. Copy the link from Preview instead.");
    }
  }

  return (
    <Card size="sm" className="min-w-0">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CardTitle className="min-w-0 [overflow-wrap:anywhere]">{quote.title}</CardTitle>
          <Badge variant="outline" className={badgeColors[status]}>{status}</Badge>
        </div>
        <CardDescription className="[overflow-wrap:anywhere]">
          {quote.destination} · {quote.travelersCount} {quote.travelersCount === 1 ? "traveller" : "travellers"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-lg tabular-nums">{currency.format(quote.totalAmount)}</strong>
          <span className="text-xs text-[var(--admin-text-muted)]">
            Valid until <time dateTime={quote.validUntil}>{date.format(validUntil)}</time>
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--admin-border)] pt-3">
          <Button asChild variant="outline" className="text-xs text-[var(--admin-primary)]">
            <a href={path} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden /> Preview
            </a>
          </Button>
          <Button type="button" variant="outline" className="text-xs" onClick={copyLink}>
            <Copy aria-hidden /> Copy Link
          </Button>
          <Button type="button" variant="outline" disabled={busy || status === "EXPIRED"}
            onClick={onSend} className="h-auto max-w-full whitespace-normal text-xs">
            {sending ? "Sending..." : "Send on WhatsApp"}
          </Button>
          <Button type="button" variant="ghost" disabled={busy} className="text-xs text-[var(--admin-danger)] sm:ml-auto" onClick={onDelete}>
            <Trash2 aria-hidden /> Delete
          </Button>
        </div>
        <p role="status" className="text-xs text-[var(--admin-text-muted)] not-empty:mt-2">{copyMessage}</p>
      </CardContent>
    </Card>
  );
}

type SectionProps = {
  leadId: string;
  phone: string;
  phoneChanged: boolean;
  optedOut: boolean;
  onDispatch: (message: CrmWhatsAppMessageRecord, activity: CrmActivityRecord) => void;
};

export function QuotesSection({ leadId, phone, phoneChanged, optedOut, onDispatch }: SectionProps) {
  const sendLock = useRef(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: string; text: string; error: boolean } | null>(null);
  const [creating, setCreating] = useState(false);
  const [quotes, setQuotes] = useState<QuoteItem[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<QuoteItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/quotes?leadId=" + encodeURIComponent(leadId), {
          cache: "no-store", signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!response.ok || !Array.isArray(data?.quotes)) {
          setLoadError(data?.error || "Could not load quotes.");
          return;
        }
        setQuotes(data.quotes);
      } catch {
        if (!controller.signal.aborted) setLoadError("Could not load quotes. Check your connection.");
      }
    }
    void load();
    return () => controller.abort();
  }, [leadId, revision]);

  // Refresh the badges and buttons if a quote expires while the tab stays open.
  useEffect(() => {
    if (!quotes) return;
    const now = Date.now();
    const deadlines = quotes
      .filter((quote) => quote.status === "DRAFT" || quote.status === "SENT")
      .map((quote) => Date.parse(quote.validUntil) + 1)
      .filter((deadline) => deadline > now);
    if (!deadlines.length) return;
    const timer = window.setTimeout(() => setQuotes([...quotes]),
      Math.min(Math.min(...deadlines) - now, 2_000_000_000));
    return () => window.clearTimeout(timer);
  }, [quotes]);

  function refresh() {
    setQuotes(null);
    setLoadError("");
    setDeleteError("");
    setRevision((value) => value + 1);
  }

  async function sendQuote(quote: QuoteItem) {
    if (sendLock.current) return;
    const report = (text: string, error = true) => setNotice({ id: quote.id, text, error });
    if (!phone.trim()) return report("Add and save a phone number for this lead first.");
    if (phoneChanged) return report("Save the updated phone number before sending.");
    if (optedOut) return report("This lead has opted out of WhatsApp messages.");
    if (isQuoteExpired({ status: quote.status, validUntil: new Date(quote.validUntil) })) {
      report("This quote has expired.");
      setRevision((value) => value + 1);
      return;
    }
    sendLock.current = true;
    setSendingId(quote.id);
    setNotice(null);
    let sent = "";
    try {
      const response = await fetch("/api/whatsapp/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, quoteId: quote.id, templateName: QUOTE_TEMPLATE }),
      });
      const data = await response.json().catch(() => null);
      if (data?.message && data.activity) onDispatch(data.message, data.activity);
      const sandbox = data?.mode === "SANDBOX";
      if (!response.ok || !data?.ok) {
        const reason = data?.error || data?.message?.failureReason || "Check the message history before retrying.";
        report(`WhatsApp send failed. ${reason}${sandbox ? " Sandbox: no real message was sent." : ""}`);
        if (response.status === 410) setRevision((value) => value + 1);
        return;
      }
      sent = sandbox ? "Sandbox success. No real message was sent." : "WhatsApp message sent.";
      if ((data.quoteStatus ?? quote.status) === "ACCEPTED") {
        report(`${sent} Quote remains accepted.`, false);
        return;
      }
      const update = await fetch("/api/quotes/" + encodeURIComponent(quote.id), {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "SENT" }),
      });
      if (!update.ok || (await update.json()).quote?.status !== "SENT") {
        report(`${sent} Could not mark this quote as SENT. Check its current status before resending.`);
        return;
      }
      report(sent, false);
    } catch {
      report(sent
        ? `${sent} Could not confirm the status update. Check the quote before resending.`
        : "Could not confirm the WhatsApp send. Check the message history before retrying.");
    } finally {
      if (sent) setRevision((value) => value + 1);
      sendLock.current = false;
      setSendingId(null);
    }
  }

  async function deleteQuote() {
    if (!selected || deleting) return;
    setDeleting(true);
    try {
      const response = await fetch("/api/quotes/" + encodeURIComponent(selected.id), { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        setDeleteError(data?.error || "Could not delete quote.");
        return;
      }
      refresh();
    } catch {
      setDeleteError("Could not confirm deletion. Refresh the list to check.");
    } finally {
      setDeleting(false);
      setSelected(null);
    }
  }

  return (
    <section aria-labelledby="quotes-heading">
      <Card>
        <CardHeader className="border-b border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="quotes-heading" className="flex items-center gap-2 text-base font-semibold">
              <FileText className="size-4 text-[var(--admin-primary)]" aria-hidden />
              Quotes
            </h2>
            <Button type="button" onClick={() => setCreating(true)} className="text-xs">
              <Plus aria-hidden /> Create Quote
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {(loadError || deleteError) && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--admin-danger-bg)] p-3 text-xs text-[var(--admin-danger)]">
              {loadError || deleteError}
              <Button type="button" variant="outline" size="sm" onClick={refresh}>
                {loadError ? "Retry" : "Refresh list"}
              </Button>
            </div>
          )}
          {!loadError && !quotes && <CardDescription role="status">Loading quotes…</CardDescription>}
          {quotes?.length === 0 && (
            <CardDescription className="py-4 text-center" role="status">No quotes yet</CardDescription>
          )}
          {quotes?.map((quote) => (
            <div key={quote.id}>
              <QuoteCard quote={quote} sending={sendingId === quote.id} busy={!!sendingId}
                onSend={() => void sendQuote(quote)}
                onDelete={() => {
                  setDeleteError("");
                  setSelected(quote);
                }} />
              {notice?.id === quote.id && (
                <p role={notice.error ? "alert" : "status"}
                  className={`mt-2 text-xs ${notice.error ? "text-[var(--admin-danger)]" : "text-[var(--admin-success)]"}`}>
                  {notice.text}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      {creating && (
        <CreateQuoteModal
          leadId={leadId}
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            refresh();
          }}
        />
      )}
      <ConfirmModal
        open={!!selected}
        title="Delete quote?"
        message={`Deleting “${selected?.title}” will also disable its share link. This cannot be undone.`}
        confirmLabel="Delete quote"
        danger
        busy={deleting}
        onConfirm={deleteQuote}
        onCancel={() => setSelected(null)}
      />
    </section>
  );
}
