# Modules 2.0 — Shared Database Schema & API Contracts

**Owner:** Team Lead applies Section 1 (`prisma/schema.prisma` + `crmConstants.ts`) to `main` **before** Ashith, Zakariya, and Fidhin create their feature branches.  
**Back to:** [Modules 2.0 Master Plan](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/README.md)

---

## 1. Prisma Schema Additions (`prisma/schema.prisma`)

Add the following fields/models so all 3 developers share the exact same database schema:

### 1.1 Small Addition to Existing `Lead` Model
Add one field to `Lead`:
```prisma
aiAutoReplyPaused   Boolean     @default(false)
```
*(Allows Staff/Admin to pause AI auto-replies for a specific lead when a human takes over the chat.)*

### 1.2 New Model: `LeadImportBatch` (Used by Ashith)
```prisma
model LeadImportBatch {
  id              String   @id @default(cuid())
  sourceType      String   // "GOOGLE_SHEET_LINK" | "CSV_UPLOAD"
  sourceLabel     String   // Sheet URL or uploaded filename
  totalRows       Int
  importedCount   Int
  updatedCount    Int
  skippedCount    Int
  failedCount     Int
  duplicatePolicy String   // "SKIP" | "UPDATE" | "IMPORT_ANYWAY"
  createdByUserId String
  createdAt       DateTime @default(now())

  @@index([createdAt])
  @@map("lead_import_batches")
}
```

### 1.3 New Model: `WhatsAppAiConfig` (Used by Zakariya & Fidhin)
Single-row configuration table (`id = "default"`):
```prisma
model WhatsAppAiConfig {
  id                      String   @id @default("default")
  isEnabled               Boolean  @default(false)
  openRouterApiKey        String?  // Encrypted/stored key; falls back to process.env.OPENROUTER_API_KEY
  modelId                 String   @default("google/gemini-2.0-flash-001")
  masterPrompt            String   @db.Text
  useDatabasePackages     Boolean  @default(true)
  autoCaptureLeads        Boolean  @default(true)
  pauseOnHumanReply       Boolean  @default(true)
  maxRepliesPerLeadPerDay Int      @default(15)
  temperature             Float    @default(0.4)
  fallbackMessage         String   @default("Thank you for messaging Travel with Sonnet! Our travel advisor will get back to you shortly.")
  updatedByUserId         String?
  updatedAt               DateTime @updatedAt

  @@map("whatsapp_ai_config")
}
```

### 1.4 New Model: `WhatsAppChatMessage` (Used by Zakariya & Fidhin)
Stores inbound customer messages and outbound AI/Human replies so the AI has conversation memory and Admin can monitor chats:
```prisma
model WhatsAppChatMessage {
  id                String   @id @default(cuid())
  leadId            String?
  phone             String
  direction         String   // "INBOUND" | "OUTBOUND"
  senderType        String   // "CUSTOMER" | "AI" | "STAFF"
  messageText       String   @db.Text
  externalMessageId String?
  modelUsed         String?
  createdAt         DateTime @default(now())

  @@index([phone, createdAt])
  @@index([leadId, createdAt])
  @@map("whatsapp_chat_messages")
}
```

### 1.5 Shared Nav Items (`src/lib/crmConstants.ts`)
Add to `CRM_NAV_ITEMS` (both `adminOnly: true`):
- `{ href: "/crm/leads/import", code: "05", label: "Bulk Import", adminOnly: true }`
- `{ href: "/crm/whatsapp-ai", code: "06", label: "WhatsApp AI", adminOnly: true }`

---

## 2. Locked API Contracts (Zero-Conflict Agreement)

Zakariya implements these exact endpoints; Fidhin's UI consumes these exact JSON shapes.

### `GET /api/whatsapp-ai/settings` (Admin Only)
Returns current AI configuration (with API key **masked**, never raw!):
```json
{
  "config": {
    "isEnabled": false,
    "hasApiKey": true,
    "apiKeyMasked": "sk-or-v1-••••••1234",
    "usingEnvKey": false,
    "modelId": "google/gemini-2.0-flash-001",
    "masterPrompt": "You are Sonnet, a friendly travel advisor...",
    "useDatabasePackages": true,
    "autoCaptureLeads": true,
    "pauseOnHumanReply": true,
    "maxRepliesPerLeadPerDay": 15,
    "temperature": 0.4,
    "fallbackMessage": "Thank you for messaging Travel with Sonnet!...",
    "updatedAt": "2026-12-22 10:30"
  },
  "activePackageCount": 8
}
```

### `PATCH /api/whatsapp-ai/settings` (Admin Only)
Request body (all fields optional, validated with Zod):
```json
{
  "isEnabled": true,
  "openRouterApiKey": "sk-or-v1-...",
  "modelId": "google/gemini-2.0-flash-001",
  "masterPrompt": "...",
  "useDatabasePackages": true,
  "autoCaptureLeads": true,
  "pauseOnHumanReply": true,
  "maxRepliesPerLeadPerDay": 15,
  "temperature": 0.4,
  "fallbackMessage": "..."
}
```
Response: Same `{ "config": { ... } }` shape as `GET` (`200 OK`).

### `POST /api/whatsapp-ai/test` (Admin Only — Playground)
Tests the Master Prompt + live DB packages **without** sending a real WhatsApp message.
Request:
```json
{
  "message": "Hi, do you have any 5-day Meghalaya packages for 4 people?",
  "history": [
    { "role": "user", "content": "Hello" },
    { "role": "assistant", "content": "Hi! Welcome to Travel with Sonnet..." }
  ]
}
```
Response:
```json
{
  "reply": "Yes! We have our Meghalaya Signature 6D/5N package...",
  "modelUsed": "google/gemini-2.0-flash-001",
  "packagesInjected": 8,
  "extractedLead": {
    "name": null,
    "destination": "Meghalaya",
    "travelDates": null,
    "numTravelers": 4
  }
}
```

### `GET /api/whatsapp-ai/conversations` (Admin Only)
Returns recent AI-handled WhatsApp threads grouped by phone/lead:
```json
{
  "threads": [
    {
      "phone": "919845011223",
      "leadId": "clx...",
      "leadName": "Aarav Sharma",
      "aiAutoReplyPaused": false,
      "lastMessage": "Yes! We have our Meghalaya package...",
      "lastSenderType": "AI",
      "lastMessageAt": "2026-12-22 10:45",
      "messageCount": 6
    }
  ]
}
```

### `POST /api/whatsapp-ai/conversations` (Admin/Assigned Staff — Toggle Per-Lead AI Pause)
Request:
```json
{
  "leadId": "clx...",
  "aiAutoReplyPaused": true
}
```
Response: `{ "leadId": "clx...", "aiAutoReplyPaused": true }`.

---

## 3. Bulk Import API Contracts (Ashith's Module)

- `POST /api/leads/import/preview` (Admin Only) — Accepts either `{ sheetUrl }` OR `{ csvText, fileName }`, parses rows, normalizes phone/email, checks PostgreSQL + intra-batch duplicates, returns `{ headers, suggestedMapping, totalRows, validRows, duplicateRows, invalidRows, previewRows }`.
- `POST /api/leads/import/commit` (Admin Only) — Accepts `{ sourceType, sourceLabel, rows, columnMapping, duplicatePolicy: "SKIP" | "UPDATE" | "IMPORT_ANYWAY", defaultSource, assignedToUserId, enrollInDrip }`, executes batch import in PostgreSQL, logs `LeadActivity` + `LeadImportBatch`, returns `{ batch, imported, updated, skipped, failed, errors }`.
- `GET /api/leads/import/history` (Admin Only) — Returns last 20 `LeadImportBatch` records.
