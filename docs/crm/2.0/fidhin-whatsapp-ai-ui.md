# Fidhin — Module 2.0-B: WhatsApp AI Tab, Master Prompt Studio & Controls UI

**Assigned To:** Fidhin  
**Git Branch:** `feature/v2-fidhin-whatsapp-ai-ui` *(branch off `main` after Team Lead merges Schema Prep)*  
**Back to:** [Modules 2.0 Master Plan](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/README.md)  
**API Contract Reference:** [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md)

### Strict Ownership Rules (Do NOT Edit Files Outside This List)
- `src/app/(admin)/crm/whatsapp-ai/page.tsx`
- `src/components/crm/whatsapp-ai/WhatsAppAiWorkspace.tsx`
- `src/components/crm/whatsapp-ai/MasterPromptEditor.tsx`
- `src/components/crm/whatsapp-ai/AiPracticalSettings.tsx`
- `src/components/crm/whatsapp-ai/AiTestPlayground.tsx`
- `src/components/crm/whatsapp-ai/AiConversationsMonitor.tsx`
- `src/components/crm/whatsapp-ai/LeadAiPauseToggle.tsx`

---

## Task V2-F1 — WhatsApp AI Page Shell & Master ON/OFF Control (`/crm/whatsapp-ai`)

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | Schema Prep merged to `main` |
| **Target Files** | `src/app/(admin)/crm/whatsapp-ai/page.tsx`, `src/components/crm/whatsapp-ai/WhatsAppAiWorkspace.tsx` |

### What This Task Does
- Creates the Admin-only `/crm/whatsapp-ai` tab with a prominent **Master ON / OFF Switch**, live status banner (showing OpenRouter key status, active model, and synced package count), and clean section tabs (`Configuration & Prompt`, `Test Chat Playground`, `AI Conversations`).

### Ready-to-Use Prompt
```text
Create src/app/(admin)/crm/whatsapp-ai/page.tsx (Admin-only Server Component; Staff sees 403 Restricted Access matching /crm/sequences) and src/components/crm/whatsapp-ai/WhatsAppAiWorkspace.tsx matching the CRM wireframe style (bg-white text-black border-black):
1. Header strip with eyebrow "06 / AI Automation (Admin Only)", title "WhatsApp AI Assistant", and a prominent Master ON / OFF toggle button that immediately calls PATCH /api/whatsapp-ai/settings with { isEnabled: !isEnabled } and shows clear visual status ("AI Auto-Reply: ON" vs "AI Auto-Reply: OFF").
2. Quick status pills: OpenRouter Key status (Configured / Missing), Active Model ID, and Synced DB Packages count.
3. Clean 3-tab switcher inside the page:
   - Tab 1: "Prompt & Practical Settings"
   - Tab 2: "Test Chat Playground"
   - Tab 3: "AI Conversations Monitor"
4. Load initial settings via GET /api/whatsapp-ai/settings (with graceful loading and error states).
```

### Checklist
- [ ] Staff users see `403 — Restricted Access`
- [ ] Master ON / OFF switch persists immediately via `PATCH /api/whatsapp-ai/settings`
- [ ] Clean 3-tab layout with zero visual clutter

---

## Task V2-F2 — Master Prompt Studio & Practical Settings Form

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-F1 |
| **Target Files** | `src/components/crm/whatsapp-ai/MasterPromptEditor.tsx`, `src/components/crm/whatsapp-ai/AiPracticalSettings.tsx` |

### What This Task Does
- Gives Admins a focused editor to train the AI's personality/rules via the **Master Prompt** (plus 2–3 practical preset starters) and configure **only practical options** — no bloated settings.

### Ready-to-Use Prompt
```text
Build MasterPromptEditor.tsx and AiPracticalSettings.tsx inside src/components/crm/whatsapp-ai/:
1. MasterPromptEditor.tsx:
   - Large, clear textarea for the Master System Prompt (character counter + clear tips: tone, greeting style, pricing honesty, when to hand off to a human).
   - 3 one-click starter prompt presets: "Friendly Travel Advisor", "Concise Quick-Quote Assistant", and "Luxury Curated Concierge" (confirm before overwriting existing text).
2. AiPracticalSettings.tsx (ONLY practical agency controls):
   - OpenRouter API Key input (password field with Show/Hide; shows masked status when already saved; leaving blank preserves existing key).
   - Model selector dropdown with curated practical OpenRouter models (google/gemini-2.0-flash-001, openai/gpt-4o-mini, anthropic/claude-3.5-haiku, meta-llama/llama-3.3-70b-instruct) + "Custom Model ID" option.
   - Practical checkboxes:
     * "Use Live Database Packages" (feeds published packages to AI automatically)
     * "Auto-Capture New Leads from WhatsApp Chat"
     * "Pause AI When Human Staff Replies"
   - Max AI Replies Per Lead / Day (number input, 1–50, default 15 — prevents runaway API cost).
   - Response Creativity / Temperature slider or selector (Focused 0.2 / Balanced 0.4 / Friendly 0.7).
   - Fallback Message textarea (sent if OpenRouter is unavailable).
   - Single "Save AI Settings" button calling PATCH /api/whatsapp-ai/settings with loading and saved confirmation feedback.
```

### Checklist
- [ ] Master Prompt editor with starter presets works cleanly
- [ ] API key input never exposes stored key; blank submission keeps existing key
- [ ] Only practical options included (zero unnecessary bloat)
- [ ] Saves cleanly via `PATCH /api/whatsapp-ai/settings`

---

## Task V2-F3 — Test Chat Playground (Sandbox Prompt Tester)

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-F1, V2-F2 |
| **Target File** | `src/components/crm/whatsapp-ai/AiTestPlayground.tsx` |

### What This Task Does
- Lets the Admin chat with their AI Assistant right inside the CRM tab to test the Master Prompt and verify it accurately quotes real database packages **before** turning it ON for live WhatsApp customers.

### Ready-to-Use Prompt
```text
Build src/components/crm/whatsapp-ai/AiTestPlayground.tsx:
- Interactive chat window where Admin can type a sample customer message (e.g., "Hi, do you have Meghalaya packages for 4 people in January?") and press Send.
- Calls POST /api/whatsapp-ai/test with { message, history } using the exact API contract in docs/crm/2.0/schema-and-api-contracts.md.
- Displays the conversation thread (Customer vs AI Assistant), plus a compact debug box showing: Model Used, Packages Injected count, and Extracted Lead Fields (Name, Destination, Dates, Group Size) so Admin can verify auto-capture quality.
- Include a "Reset Test Chat" button and 3 quick-test sample prompts.
```

### Checklist
- [ ] Multi-turn chat works in playground without sending real WhatsApp messages
- [ ] Shows extracted lead details and number of DB packages injected
- [ ] Clear error feedback if OpenRouter API key is missing or invalid

---

## Task V2-F4 — AI Conversations Monitor & Per-Lead Pause Toggle

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-F1 |
| **Target Files** | `src/components/crm/whatsapp-ai/AiConversationsMonitor.tsx`, `src/components/crm/whatsapp-ai/LeadAiPauseToggle.tsx` |

### What This Task Does
- Shows all recent WhatsApp AI conversations with a link to each captured CRM lead and a 1-click **Pause / Resume AI** button so human staff can take over any conversation instantly.

### Ready-to-Use Prompt
```text
Build two components in src/components/crm/whatsapp-ai/:
1. AiConversationsMonitor.tsx:
   - Fetches GET /api/whatsapp-ai/conversations and lists recent WhatsApp threads (Customer Name / Phone, Link to /crm/leads/[leadId], Message Count, Last Message preview, Last Updated, AI Status badge: Active vs Paused).
   - Clicking a thread opens its message history (Customer vs AI vs Staff labels) in a side panel or expandable drawer.
   - Includes a 1-click "Pause AI (Human Takeover)" / "Resume AI" button calling POST /api/whatsapp-ai/conversations with { leadId, aiAutoReplyPaused }.
2. LeadAiPauseToggle.tsx:
   - Small self-contained client component ({ leadId, initialPaused }) that displays "WhatsApp AI: Active / Paused" and toggles via POST /api/whatsapp-ai/conversations. (Designed to be dropped cleanly into LeadDetailWorkspace during final merge without creating conflicts beforehand.)
```

### Checklist
- [ ] Conversations list loads real threads and links to CRM leads
- [ ] 1-click Pause / Resume AI persists via `POST /api/whatsapp-ai/conversations`
- [ ] `LeadAiPauseToggle` is self-contained and ready for final integration
- [ ] `npx tsc --noEmit` passes cleanly on Fidhin's branch
