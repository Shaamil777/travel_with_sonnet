# Phase 5 — WhatsApp Cloud API, Webhooks & Drip Automation

**Status:** Done (`4 / 4` tasks complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T5.1 — WhatsApp Cloud API Service, Sandbox Fallback & Send API

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T2.5 |
| **Blueprint Ref** | CRM-06, NFR-7.3, NFR-7.5 |

### What This Task Does
- Sends approved WhatsApp templates via Meta Cloud API v21.0 when credentials are present, or uses automatic Sandbox mode in development.
- Logs every outbound message to `whatsapp_messages` and `lead_activities`, blocking opted-out leads.

### Files Involved
- `src/lib/whatsapp.ts`
- `src/app/api/whatsapp/send/route.ts`

### Ready-to-Use Prompt
```text
Create src/lib/whatsapp.ts with getWhatsAppMode() returning LIVE when WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN are set, else SANDBOX. Implement dispatchWhatsAppTemplate() calling Meta Graph API v21.0 (with retry on 5xx/network failure, no retry on 4xx) and sendAndLogWhatsAppTemplate() that enforces lead.isOptedOut, writes WhatsAppMessage to PostgreSQL, and appends WHATSAPP_SENT to LeadActivity. Build POST /api/whatsapp/send enforcing requireCrmUser(), canAccessLead(), approved-template whitelist, and opt-out blocking.
```

### Checklist
- [x] Automatic LIVE vs SANDBOX mode detection
- [x] Retry logic on transient Meta API failures
- [x] Opted-out leads and unapproved templates blocked (`400`)
- [x] Every message persisted in `whatsapp_messages` and `lead_activities`

---

## Task T5.2 — Meta Webhook Verification & Delivery Status Tracking

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T5.1 |
| **Blueprint Ref** | CRM-06 |

### What This Task Does
- Verifies Meta webhook ownership (`GET`) and updates message delivery status (`SENT` → `DELIVERED` → `READ` / `FAILED`) on callbacks (`POST`).

### Files Involved
- `src/app/api/webhooks/whatsapp/route.ts`

### Ready-to-Use Prompt
```text
Implement GET and POST in src/app/api/webhooks/whatsapp/route.ts. GET verifies hub.mode === "subscribe" and hub.verify_token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN, returning hub.challenge as text/plain (200) or 403. POST parses Meta entry[].changes[].value.statuses[] callbacks and updates WhatsAppMessage.deliveryStatus and failureReason by externalMessageId. In SANDBOX mode, also accept authenticated sandboxSimulate payloads for QA testing from Lead Detail.
```

### Checklist
- [x] Meta `GET` challenge verification implemented
- [x] Meta `POST` delivery status callbacks update `WhatsAppMessage`
- [x] Sandbox simulation supported for QA in dev

---

## Task T5.3 — Drip Sequences CRUD, Step Builder & Enrollment Monitor (`/crm/sequences`)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T2.1, T5.1 |
| **Blueprint Ref** | CRM-07 |

### What This Task Does
- Lets Admins create, edit, reorder steps, enable/disable, and delete multi-step WhatsApp drip sequences and monitor all lead enrollments.

### Files Involved
- `src/app/(admin)/crm/sequences/page.tsx`
- `src/components/crm/sequences/SequencesManager.tsx`
- `src/app/api/sequences/route.ts`
- `src/app/api/sequences/[id]/route.ts`

### Ready-to-Use Prompt
```text
Implement Admin-only Drip Sequence management backed by PostgreSQL. Build GET/POST /api/sequences and PATCH/DELETE /api/sequences/[id] using transactional step replacement. Connect /crm/sequences and SequencesManager to real Prisma sequences and enrollments, showing live/sandbox WhatsApp mode, active enrollment counts, dynamic step builder (add, remove, move up/down, delay, template, stop rules), Enable/Disable/Delete controls, and the Enrollment Monitor table with status filter and manual Stop button.
```

### Checklist
- [x] Staff blocked (`403`) on `/crm/sequences` and `/api/sequences`
- [x] Full sequence & step CRUD persists in PostgreSQL
- [x] Enrollment Monitor displays real enrollments with Stop control

---

## Task T5.4 — Idempotent Drip Step Runner & Lead Enrollment Controls

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T5.1, T5.3, T2.5 |
| **Blueprint Ref** | CRM-07, NFR-7.3 |

### What This Task Does
- Executes due drip steps safely without duplicates (via optimistic locking), callable by Admin or cron (`CRON_SECRET`), and adds manual Enroll/Stop/Resume controls on Lead Detail.

### Files Involved
- `src/lib/dripHelpers.ts`
- `src/app/api/sequences/run/route.ts`
- `src/app/api/leads/[id]/enrollment/route.ts`
- `src/app/(admin)/crm/leads/[id]/page.tsx`
- `src/components/crm/leads/LeadDetailWorkspace.tsx`

### Ready-to-Use Prompt
```text
Implement runDueDripSteps() in src/lib/dripHelpers.ts using an atomic optimistic lock (updateMany matching id, status="ACTIVE", and currentStep) before dispatching each due step via sendAndLogWhatsAppTemplate() so concurrent runs never double-send. Expose POST /api/sequences/run (authorized by Admin session OR CRON_SECRET header). Build POST /api/leads/[id]/enrollment (ENROLL, STOP, RESUME) and wire LeadDetailWorkspace to real /api/whatsapp/send, Sandbox Simulate Delivered/Read buttons, and Admin drip enrollment controls.
```

### Checklist
- [x] Idempotent runner prevents duplicate dispatches
- [x] Supports both Admin click (`Run Due Steps Now`) and cron (`CRON_SECRET`)
- [x] Lead Detail wired to real WhatsApp send, webhook simulation, and Enroll/Stop/Resume
