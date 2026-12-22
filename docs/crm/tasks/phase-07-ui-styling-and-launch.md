# Phase 7 — Final Brand UI, Live WhatsApp & Production Launch

**Status:** Pending (`0 / 3` tasks complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T7.1 — CRM Brand Visual Design System Upgrade

| Field | Value |
|---|---|
| **Status** | Pending |
| **Priority** | Medium |
| **Depends On** | T6.3 |
| **Blueprint Ref** | NFR-7.2 (Usability & Responsive Design) |

### What This Task Does
- Upgrades the CRM from black-and-white wireframes to a clean, polished, responsive dashboard aligned with the Travel with Sonnet brand.

### Files Involved
- `src/app/(admin)/crm/layout.tsx`
- `src/components/crm/**`

### Ready-to-Use Prompt
```text
Upgrade all CRM screens (/login, /crm, /crm/leads, /crm/leads/new, /crm/leads/[id], /crm/sequences, /crm/users) from black-and-white wireframe classes to a clean, modern, high-contrast Travel with Sonnet operational UI. Add semantic color badges for the 6 pipeline stages (New, Contacted, Follow-up, Interested, Converted, Lost), clear Overdue/Today follow-up urgency styling, refined tables/cards/forms, accessible focus rings, and a clean mobile/tablet navigation drawer. Do NOT alter any API calls, RBAC checks, form field names, or business logic.
```

### Checklist
- [ ] Consistent brand colors, typography, and spacing across all 7 CRM screens
- [ ] Semantic badges for pipeline stages, follow-up urgency, and WhatsApp statuses
- [ ] Responsive on desktop (1440px), tablet (768px), and mobile (390px)
- [ ] All Phase 6 UAT flows still pass with zero regressions

---

## Task T7.2 — Live Meta WhatsApp Cloud API Cutover & Cron Scheduler

| Field | Value |
|---|---|
| **Status** | Pending |
| **Priority** | High (Required before Go-Live) |
| **Depends On** | T6.3, Client Meta Business Account & Approved Templates |
| **Blueprint Ref** | CRM-06, CRM-07, NFR-7.3, NFR-7.5 |

### What This Task Does
- Switches WhatsApp from Sandbox mode to live Meta Cloud API, registers the webhook, syncs approved template names, and schedules automatic due-step execution.

### Files Involved
- `src/lib/crmConstants.ts` (final Meta-approved template names & copy)
- `.env.example` (document `AUTH_SECRET`, `CRON_SECRET`, `WHATSAPP_*`)
- `vercel.json` (or hosting cron config)

### Ready-to-Use Prompt
```text
Prepare the CRM for live Meta WhatsApp Cloud API operation:
1. Update WHATSAPP_TEMPLATES in src/lib/crmConstants.ts to match the exact Meta-approved template names and body copy from the client's Meta Business Manager.
2. Ensure .env.example documents AUTH_SECRET, CRON_SECRET, DATABASE_URL, and all WHATSAPP_* variables clearly.
3. Configure a recurring cron schedule (every 5-15 minutes) to call POST /api/sequences/run with Authorization: Bearer <CRON_SECRET>.
4. Register https://<production-domain>/api/webhooks/whatsapp in Meta Developer Console and verify GET challenge + live SENT -> DELIVERED -> READ callbacks on a test phone number.
```

### Checklist
- [ ] `WHATSAPP_TEMPLATES` matches Meta-approved template names
- [ ] CRM displays `WhatsApp Mode: Meta Cloud API (Live)` in production
- [ ] Cron schedule invokes `POST /api/sequences/run` successfully
- [ ] Live webhook updates `SENT` → `DELIVERED` → `READ` in PostgreSQL

---

## Task T7.3 — Production Deployment, Database Backup & Client Handover

| Field | Value |
|---|---|
| **Status** | Pending |
| **Priority** | High |
| **Depends On** | T7.1, T7.2 |
| **Blueprint Ref** | Project Overview Phase 5 (Deployment & Handover) |

### What This Task Does
- Deploys the app to production over HTTPS, provisions the real Admin account (removing dev seed passwords), adds a DB backup script, and provides an Admin handover guide.

### Files Involved
- `scripts/backup-db.ps1` (or `.sh`)
- `docs/crm/handover-guide.md`

### Ready-to-Use Prompt
```text
Complete production launch and client handover for Travel with Sonnet CRM:
1. Provision production PostgreSQL, push the Prisma schema, and create the real client Admin account with a strong password (never deploy dev seed passwords Admin@1234 / Staff@1234 to production).
2. Configure production environment variables (32+ byte AUTH_SECRET, DATABASE_URL, CRON_SECRET, NEXT_PUBLIC_GA4_MEASUREMENT_ID, WHATSAPP_*), and verify HTTPS/TLS.
3. Add a simple pg_dump backup script in scripts/backup-db.ps1 with restore instructions.
4. Write docs/crm/handover-guide.md explaining daily Admin operations: creating/deactivating staff, assigning leads, managing drip sequences, exporting CSV, rotating secrets, and running database backups.
```

### Checklist
- [ ] Production deployment live over HTTPS with zero server errors
- [ ] Real Admin account created; zero dev/default credentials in production DB
- [ ] Database backup script created and tested
- [ ] `docs/crm/handover-guide.md` delivered
