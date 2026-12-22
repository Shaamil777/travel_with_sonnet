# Travel with Sonnet — CRM Modules 2.0 Master Plan

**Scope:** Two new CRM 2.0 modules built in parallel by 3 team members (**Ashith**, **Zakariya**, **Fidhin**) on top of the existing Next.js 16 + Prisma + PostgreSQL CRM.  
**Core Rule:** Every developer owns strictly isolated directories and works on their own Git feature branch to guarantee **zero merge conflicts**.

---

## 1. What Is in Modules 2.0?

| Module | What It Does | Owner |
|---|---|---|
| **Module 2.0-A: Google Sheets & Bulk Lead Import** | Import leads in bulk from **Google Sheets links** (public/shared sheet URL) or **CSV uploads**, map columns, preview rows, run **duplicate checks** (by normalized phone & email against PostgreSQL + within the batch), and choose Skip / Update / Import with a full import summary. | **Ashith** |
| **Module 2.0-B: WhatsApp AI Assistant (Backend Engine)** | Connects **OpenRouter API** to incoming Meta WhatsApp messages. Uses live **Travel Packages from the database** + Admin's **Master Prompt** to reply like a real travel assistant, auto-capture new leads from WhatsApp chats, respect opt-outs & daily reply limits, and pause AI when human staff takes over. | **Zakariya** |
| **Module 2.0-B: WhatsApp AI Assistant (Admin UI & Controls)** | Builds the **`/crm/whatsapp-ai` tab** with a global **ON / OFF switch**, **Master Prompt editor**, practical settings (OpenRouter API key, model selector, package sync toggle, auto-lead-capture toggle, max daily replies, human handover, fallback message), a **Test Chat Playground**, live AI chat monitor, and per-lead AI pause toggle. | **Fidhin** |

---

## 2. Team Ownership Matrix (Strict File Boundaries)

| Developer | Git Branch | Owned Files & Folders (Edit ONLY These) | Task File |
|---|---|---|---|
| **Team Lead (Prep)** | `chore/v2-schema-and-nav` *(merge first)* | `prisma/schema.prisma`, `src/lib/crmConstants.ts` (nav links only) | [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md) |
| **Ashith** | `feature/v2-ashith-sheets-import` | `src/lib/leadImport.ts`, `src/app/api/leads/import/**`, `src/app/(admin)/crm/leads/import/**`, `src/components/crm/import/**` | [ashith-google-sheets-import.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/ashith-google-sheets-import.md) |
| **Zakariya** | `feature/v2-zakariya-whatsapp-ai-engine` | `src/lib/openrouter.ts`, `src/lib/whatsappAiEngine.ts`, `src/app/api/whatsapp-ai/**`, `src/app/api/webhooks/whatsapp/route.ts` | [zakariya-whatsapp-ai-engine.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/zakariya-whatsapp-ai-engine.md) |
| **Fidhin** | `feature/v2-fidhin-whatsapp-ai-ui` | `src/app/(admin)/crm/whatsapp-ai/**`, `src/components/crm/whatsapp-ai/**` | [fidhin-whatsapp-ai-ui.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/fidhin-whatsapp-ai-ui.md) |

---

## 3. Git Branching & Conflict-Free Workflow (Mandatory)

**Yes — every intern MUST work on a separate branch.** Never push directly to `main`.

### Step-by-Step Merge Plan
1. **Step 0 — Shared Schema Prep (Team Lead, 15 mins):**
   - Apply the schema additions from [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md) to `prisma/schema.prisma` and add the 2 new nav items (`Bulk Import`, `WhatsApp AI`) to `src/lib/crmConstants.ts`.
   - Run `npx prisma generate` and `npx prisma db push`, commit, and merge into `main`.
   - *Why this prevents 99% of conflicts:* None of the 3 interns ever have to edit `prisma/schema.prisma` or `crmConstants.ts` at the same time.
2. **Step 1 — Interns Branch Off Updated `main`:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/v2-ashith-sheets-import      # Ashith
   git checkout -b feature/v2-zakariya-whatsapp-ai-engine  # Zakariya
   git checkout -b feature/v2-fidhin-whatsapp-ai-ui     # Fidhin
   ```
3. **Step 2 — Parallel Development (Zero Blocking):**
   - **Ashith** builds & tests Bulk Import completely independently.
   - **Zakariya** builds & tests the OpenRouter + WhatsApp AI APIs using the exact JSON contracts in [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md).
   - **Fidhin** builds & tests the `/crm/whatsapp-ai` UI against the same JSON contracts (can use temporary local mock responses if testing before Zakariya merges, then point straight to `/api/whatsapp-ai/*`).
4. **Step 3 — Clean Merge Order into `main`:**
   1. Merge `feature/v2-ashith-sheets-import` → `main` (100% independent)
   2. Merge `feature/v2-zakariya-whatsapp-ai-engine` → `main` (AI backend APIs live)
   3. Fidhin rebases/pulls `main` into `feature/v2-fidhin-whatsapp-ai-ui`, verifies live UI ↔ API integration, then merges → `main`.
   4. Final integration QA + `npx tsc --noEmit`.

---

## 4. Practical Scope Guardrails (No Unwanted Bloat)

- **Keep options practical:** Only include controls the travel agency actually uses (ON/OFF switch, Master Prompt, OpenRouter API Key & Model, Package Knowledge Sync, Auto-Capture Leads, Max Daily AI Replies, Human Handover/Pause, Fallback Message, Test Chat).
- **Do NOT add:** Complex workflow drag-and-drop node builders, voice/audio transcription, image generation, multi-tenant billing, or third-party Zapier/OAuth Google Drive file pickers (standard Google Sheets link + CSV upload is faster, zero-OAuth, and works immediately).
- **RBAC rule:** Both **Bulk Import** (`/crm/leads/import`) and **WhatsApp AI** (`/crm/whatsapp-ai`) are **Admin-only** (`requireCrmAdmin()`). Staff can only see/pause AI on their own assigned leads if permitted.

---

## 5. Files in This Folder

- [schema-and-api-contracts.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/schema-and-api-contracts.md) — Shared Prisma models & exact API contracts
- [ashith-google-sheets-import.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/ashith-google-sheets-import.md) — Ashith's tasks (`V2-A1` to `V2-A4`)
- [zakariya-whatsapp-ai-engine.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/zakariya-whatsapp-ai-engine.md) — Zakariya's tasks (`V2-Z1` to `V2-Z4`)
- [fidhin-whatsapp-ai-ui.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/fidhin-whatsapp-ai-ui.md) — Fidhin's tasks (`V2-F1` to `V2-F4`)
