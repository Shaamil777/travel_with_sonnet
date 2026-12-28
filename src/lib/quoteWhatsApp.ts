import type { Quote } from "@prisma/client";
import { SITE_DATA } from "@/data/site";

// Separate from the generic picker: this template requires a saved quote.
export const QUOTE_TEMPLATE = "travel_quote_v1";

export function buildQuoteMessage(
  name: string,
  quote: Pick<Quote, "title" | "travelersCount" | "totalAmount" | "validUntil" | "token">,
  origin: string,
) {
  const base = SITE_DATA.domain ? `https://${SITE_DATA.domain}` : origin;
  const link = new URL("/quotes/" + encodeURIComponent(quote.token), base).href;
  const total = quote.totalAmount.toLocaleString("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  });
  const until = quote.validUntil.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  });
  const recipient = name.trim().replace(/\s+/g, " ") || "Traveller";
  const title = quote.title.trim().replace(/\s+/g, " ");
  const count = String(quote.travelersCount);
  return {
    // Positional body parameters for the English template in live mode.
    parameters: [recipient, title, count, total, until, link],
    content: `Hi ${recipient}, here’s your Travel with Sonnet quote for ${title}.\nTravellers: ${count} · Total: ${total}\nValid until ${until}\nView proposal: ${link}`,
  };
}
