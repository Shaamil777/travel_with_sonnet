"use client";

import { use, useEffect, useState } from "react";
import { Check, CircleCheck, MapPin, Minus, Printer } from "lucide-react";
import type { Quote } from "@prisma/client";
import styles from "./proposal.module.css";

type PublicQuote = Pick<Quote,
  "title" | "destination" | "travelersCount" | "pricePerPerson" | "discount" |
  "totalAmount" | "inclusions" | "exclusions" | "notes" | "status"
> & { travelDate: string | null; validUntil: string; isExpired: boolean };

const money = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const date = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});

function Details({ title, items, included }: { title: string; items: string[]; included?: boolean }) {
  const Icon = included ? Check : Minus;
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {items.map((item, i) => (
          <li key={i}><Icon aria-hidden size={17} color={included ? "#28634f" : "#a04b25"} />{item}</li>
        ))}
      </ul>
    </section>
  );
}

function lines(text: string) {
  return text.split("\n").map((item) => item.trim()).filter(Boolean);
}

export function Proposal({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  return <ProposalContent key={token} endpoint={`/api/quotes/public/${encodeURIComponent(token)}`} />;
}

function ProposalContent({ endpoint }: { endpoint: string }) {
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [failure, setFailure] = useState<"missing" | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [sending, setSending] = useState(false);
  const [acceptError, setAcceptError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        if (response.status === 404) return setFailure("missing");
        if (!response.ok) return setFailure("error");
        const data = await response.json();
        if (!data?.quote) return setFailure("error");
        if (!controller.signal.aborted) setQuote(data.quote);
      } catch {
        if (!controller.signal.aborted) setFailure("error");
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, attempt]);

  useEffect(() => {
    if (!quote || quote.isExpired || quote.status === "ACCEPTED") return;
    // Recheck long deadlines in stages to stay within the browser timer limit.
    const deadline = Date.parse(quote.validUntil) + 1;
    let timer: number;
    function schedule() {
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(schedule, Math.min(remaining, 2_000_000_000));
        return;
      }
      setQuote((current) => current && current.status !== "ACCEPTED"
        ? { ...current, isExpired: true, status: "EXPIRED" } : current);
    }
    schedule();
    return () => window.clearTimeout(timer);
  }, [quote]);

  function reload() {
    setFailure(null);
    setQuote(null);
    setAcceptError("");
    setAttempt((value) => value + 1);
  }

  async function accept() {
    if (!quote || sending || quote.isExpired || quote.status === "ACCEPTED") return;
    setSending(true);
    setAcceptError("");
    try {
      const response = await fetch(endpoint + "/accept", { method: "POST" });
      if (response.status === 404) return setFailure("missing");
      if (response.status === 410) {
        setQuote({ ...quote, status: "EXPIRED", isExpired: true });
        return;
      }
      if (response.status === 409) {
        setAcceptError("Your proposal has changed. Reload it to review the latest details.");
        return;
      }
      if (!response.ok || (await response.json()).status !== "ACCEPTED") throw new Error();
      setQuote({ ...quote, status: "ACCEPTED", isExpired: false });
    } catch {
      setAcceptError("We couldn’t confirm your acceptance. Reload to check the status before trying again.");
    } finally {
      setSending(false);
    }
  }

  if (failure === "missing") return (
    <div className={styles.message} role="alert">
      <h1>Quote not found</h1>
      <p>Check the link or ask your travel advisor for a new one.</p>
    </div>
  );
  if (failure) return (
    <div className={styles.message} role="alert">
      <p>We couldn’t load your proposal. Check your connection and try again.</p>
      <button onClick={reload}>Try again</button>
    </div>
  );
  if (!quote) return <p role="status" className={styles.message}>Loading your proposal…</p>;

  return <ProposalDetails quote={quote} sending={sending} acceptError={acceptError} accept={accept} reload={reload} />;
}

function ProposalDetails({ quote, sending, acceptError, accept, reload }: {
  quote: PublicQuote;
  sending: boolean;
  acceptError: string;
  accept: () => void;
  reload: () => void;
}) {
  const accepted = quote.status === "ACCEPTED";
  const expired = quote.isExpired || quote.status === "EXPIRED";
  const included = lines(quote.inclusions);
  const excluded = lines(quote.exclusions);
  const count = quote.travelersCount;
  const travellers = count === 1 ? "traveller" : "travellers";

  return (
    <>
      <header className={styles.hero}>
        <p className={styles.kicker}>Your travel proposal</p>
        <h1>{quote.title}</h1>
        <p className={styles.place}><MapPin size={17} aria-hidden />{quote.destination}</p>
      </header>
      <div className={styles.body}>
        <dl className={styles.facts}>
          {quote.travelDate && <div><dt>Travel date</dt><dd>{date.format(new Date(quote.travelDate))}</dd></div>}
          <div><dt>Travellers</dt><dd>{count}</dd></div>
          <div><dt>Valid until</dt><dd>{date.format(new Date(quote.validUntil))}</dd></div>
        </dl>
        <section className={styles.pricing}>
          <h2>Price breakdown</h2>
          <dl>
            <div><dt>{money.format(quote.pricePerPerson)} per person × {count} {travellers}</dt>
              <dd>{money.format(quote.pricePerPerson * count)}</dd></div>
            <div><dt>Discount</dt><dd>{quote.discount > 0 && "− "}{money.format(quote.discount)}</dd></div>
            <div className={styles.total}><dt>Total</dt><dd>{money.format(quote.totalAmount)}</dd></div>
          </dl>
        </section>
        {(included.length > 0 || excluded.length > 0) && (
          <div className={styles.lists}>
            {included.length > 0 && <Details title="Inclusions" items={included} included />}
            {excluded.length > 0 && <Details title="Exclusions" items={excluded} />}
          </div>
        )}
        {quote.notes?.trim() && <section className={styles.notes}><h2>Notes</h2><p>{quote.notes.trim()}</p></section>}
        <div role="status">
          {accepted ? (
            <p className={styles.confirmation}><CircleCheck aria-hidden size={21} />Proposal accepted. Thank you for choosing Travel with Sonnet.</p>
          ) : expired ? (
            <p className={styles.warning}>This proposal has expired. Ask your travel advisor for an updated quote.</p>
          ) : acceptError && <p className={styles.warning}>{acceptError}</p>}
        </div>
        <div className={styles.actions}>
          <button className={styles.print} onClick={() => window.print()}><Printer size={18} aria-hidden />Print / Save PDF</button>
          {!accepted && (acceptError && !expired
            ? <button onClick={reload}>Reload proposal</button>
            : <button onClick={accept} disabled={sending || expired}>{sending ? "Accepting…" : "Accept Proposal"}</button>
          )}
        </div>
      </div>
    </>
  );
}
