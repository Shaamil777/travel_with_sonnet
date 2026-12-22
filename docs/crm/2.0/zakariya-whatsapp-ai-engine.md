# Zakariya — Module 2.0-B: WhatsApp AI Assistant Engine (OpenRouter + Live DB Packages)

**Assigned To:** Zakariya  
**Git Branch:** `feature/v2-zakariya-whatsapp-ai-engine` *(branch off `main` after Team Lead merges Schema Prep)*  
**Back to:** [Modules 2.0 Master Plan](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/README.md)  
**API Contract Reference:** [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md)

### Strict Ownership Rules (Do NOT Edit Files Outside This List)
- `src/lib/openrouter.ts`
- `src/lib/whatsappAiEngine.ts`
- `src/app/api/whatsapp-ai/settings/route.ts`
- `src/app/api/whatsapp-ai/test/route.ts`
- `src/app/api/whatsapp-ai/conversations/route.ts`
- `src/app/api/webhooks/whatsapp/route.ts` *(add inbound text message hook without breaking existing delivery status callbacks)*

---

## Task V2-Z1 — OpenRouter API Client & Safe Reply Helper

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | Schema Prep merged to `main` |
| **Target File** | `src/lib/openrouter.ts` |

### What This Task Does
- Talks to OpenRouter's OpenAI-compatible chat completions endpoint (`https://openrouter.ai/api/v1/chat/completions`) using the saved API key (or `process.env.OPENROUTER_API_KEY`), with timeout, error handling, and clean fallback.

### Ready-to-Use Prompt
```text
Create src/lib/openrouter.ts to call OpenRouter (https://openrouter.ai/api/v1/chat/completions):
1. Accept { apiKey, modelId, systemPrompt, messages, temperature, maxTokens }.
2. Send required OpenRouter headers: Authorization: Bearer <apiKey>, Content-Type: application/json, HTTP-Referer (from NEXTAUTH_URL or https://travelsonnet.com), and X-Title: "Travel with Sonnet CRM".
3. Enforce a 20-second AbortController timeout so webhook/API calls never hang.
4. Return { ok: true, content, modelUsed } on success, or { ok: false, error } on failure (never leak the raw API key in error logs or responses).
5. Export maskApiKey(key: string | null): string helper (e.g., "sk-or-v1-••••••1234").
```

### Checklist
- [ ] Calls OpenRouter `/chat/completions` cleanly with timeout protection
- [ ] Raw API key is never logged or returned in errors
- [ ] `maskApiKey()` masks keys cleanly for Admin UI display

---

## Task V2-Z2 — WhatsApp AI Brain: Package Knowledge, Lead Auto-Capture & Safety Guardrails

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-Z1 |
| **Target File** | `src/lib/whatsappAiEngine.ts` |

### What This Task Does
- Builds the live AI context by combining Admin's **Master Prompt** + published **Travel Packages** from the database + recent chat history for that customer.
- Automatically captures new customers as CRM `Lead`s from WhatsApp chats, extracts trip details (name, destination, dates, group size), honors opt-out keywords (`STOP` / `UNSUBSCRIBE`), enforces daily reply limits, and respects per-lead human takeover (`aiAutoReplyPaused`).

### Ready-to-Use Prompt
```text
Create src/lib/whatsappAiEngine.ts implementing the core Travel with Sonnet WhatsApp AI Assistant:
1. getOrCreateAiConfig(): fetches WhatsAppAiConfig(id="default") or initializes it with a sensible Travel with Sonnet default master prompt.
2. buildPackageCatalogContext(): loads published travel packages from the database (Prisma travelPackage where status="PUBLISHED", and if empty falls back to published packages from cmsStore.ts so it works seamlessly with the current CMS!). Format concisely (Title, Destination, Duration, Starting Price, Short Description, Highlights) so token usage stays low and accurate.
3. generateAiReply({ config, customerMessage, history, existingLead }):
   - Combine config.masterPrompt + live package catalog (if config.useDatabasePackages is true) + strict behavioral instruction: never invent fake prices or unavailable packages; if unsure, offer to connect with a human travel advisor; ask politely for name, destination, travel dates, and group size when missing.
   - Ask the model to return a clean response (or structured JSON with { reply, extracted: { name, destination, travelDates, numTravelers, wantsHuman } } with graceful plain-text fallback).
   - Call OpenRouter via src/lib/openrouter.ts; on failure, return config.fallbackMessage.
4. handleIncomingWhatsAppMessage({ phone, text, externalMessageId, profileName }):
   - Save the inbound WhatsAppChatMessage (direction="INBOUND", senderType="CUSTOMER").
   - Check opt-out keywords ("stop", "unsubscribe", "opt out"): if matched, mark Lead.isOptedOut=true, stop active drips via stopActiveEnrollmentsForLead(), and do NOT send an AI reply.
   - Find existing Lead by normalized phone. If none exists and config.autoCaptureLeads is true, create a new Lead (status="NEW", source="SOCIAL_MEDIA", name=profileName || "WhatsApp Enquiry", phone, email="whatsapp-<digits>@pending.local") and log CREATED in LeadActivity.
   - If !config.isEnabled OR lead.isOptedOut OR lead.aiAutoReplyPaused -> stop here (inbound message is still saved).
   - Enforce config.maxRepliesPerLeadPerDay by counting today's OUTBOUND AI messages for this phone.
   - Load last 10 WhatsAppChatMessage turns for context, call generateAiReply(), update Lead fields if new destination/dates/numTravelers were extracted, dispatch the text reply via Meta Cloud API (or Sandbox log when in SANDBOX mode), save OUTBOUND AI WhatsAppChatMessage, and if wantsHuman is true, set lead.aiAutoReplyPaused=true and log a LeadActivity note.
```

### Checklist
- [ ] Injects real published travel packages into AI context
- [ ] Auto-creates CRM Lead for new WhatsApp numbers when enabled
- [ ] Honors `STOP`/`UNSUBSCRIBE`, `isEnabled`, `aiAutoReplyPaused`, and daily rate limit
- [ ] Falls back safely to `config.fallbackMessage` if OpenRouter errors

---

## Task V2-Z3 — WhatsApp AI Settings, Test Playground & Conversations APIs

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-Z2 |
| **Target Files** | `src/app/api/whatsapp-ai/settings/route.ts`, `src/app/api/whatsapp-ai/test/route.ts`, `src/app/api/whatsapp-ai/conversations/route.ts` |

### What This Task Does
- Implements the exact REST API endpoints defined in [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md) so Fidhin's UI plugs straight in with zero friction.

### Ready-to-Use Prompt
```text
Build the three API route files matching the exact JSON contracts in docs/crm/2.0/schema-and-api-contracts.md:
1. src/app/api/whatsapp-ai/settings/route.ts (Admin-only via requireCrmAdmin()):
   - GET: return { config (with apiKeyMasked, hasApiKey, usingEnvKey — NEVER raw openRouterApiKey), activePackageCount }.
   - PATCH: validate with Zod (isEnabled, openRouterApiKey, modelId, masterPrompt, useDatabasePackages, autoCaptureLeads, pauseOnHumanReply, maxRepliesPerLeadPerDay [1..100], temperature [0..1], fallbackMessage). Only overwrite openRouterApiKey if a non-empty new key is provided (allow explicit clear with clearApiKey: true). Revalidate /crm/whatsapp-ai.
2. src/app/api/whatsapp-ai/test/route.ts (Admin-only):
   - POST: accepts { message, history? }. Calls generateAiReply() using the current saved config + live package catalog WITHOUT sending any WhatsApp message or creating a lead. Returns { reply, modelUsed, packagesInjected, extractedLead }.
3. src/app/api/whatsapp-ai/conversations/route.ts:
   - GET (Admin-only): returns recent WhatsAppChatMessage threads grouped by phone with leadId, leadName, aiAutoReplyPaused, lastMessage, lastSenderType, lastMessageAt, messageCount (and optional ?phone=... to fetch full message history for one thread).
   - POST (CRM user with canAccessLead check): accepts { leadId, aiAutoReplyPaused: boolean } to pause/resume AI auto-reply on a specific lead and logs a LeadActivity entry.
```

### Checklist
- [ ] Exact JSON response shapes match `schema-and-api-contracts.md`
- [ ] Raw OpenRouter API key is never returned in `GET` or `PATCH`
- [ ] `/api/whatsapp-ai/test` works without touching live WhatsApp or leads
- [ ] Per-lead AI pause enforces `canAccessLead()`

---

## Task V2-Z4 — Hook Inbound Meta WhatsApp Messages into Webhook

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-Z2 |
| **Target File** | `src/app/api/webhooks/whatsapp/route.ts` |

### What This Task Does
- Extends the existing WhatsApp webhook `POST` handler to detect incoming customer text messages (`value.messages[]`) and pass them to `handleIncomingWhatsAppMessage()` while keeping existing delivery status callbacks (`value.statuses[]`) 100% intact.

### Ready-to-Use Prompt
```text
Update POST in src/app/api/webhooks/whatsapp/route.ts to also handle inbound WhatsApp customer messages alongside existing delivery status callbacks:
1. Keep existing sandboxSimulate and entry[].changes[].value.statuses[] logic completely untouched.
2. Inside the same entry[].changes[] loop, check value.messages[] (and value.contacts[] for profile.name).
3. For each inbound message with type === "text" and text.body, call handleIncomingWhatsAppMessage({ phone: msg.from, text: msg.text.body, externalMessageId: msg.id, profileName }) safely inside a try/catch so webhook always returns 200 OK to Meta (preventing Meta retry storms).
4. Add a Sandbox test shortcut (sandboxInbound: true, authenticated Admin only) so QA can simulate an incoming WhatsApp customer message end-to-end without live Meta credentials.
```

### Checklist
- [ ] Existing `statuses[]` delivery webhook behavior untouched
- [ ] Inbound Meta text messages trigger `handleIncomingWhatsAppMessage()`
- [ ] Webhook always returns `200 OK` safely even if OpenRouter fails
- [ ] `npx tsc --noEmit` passes cleanly on Zakariya's branch
