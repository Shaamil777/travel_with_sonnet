# Travel with Sonnet — CRM Master Roadmap & Task Tracker

This folder is the **single, organized task hub** for building, testing, and launching the Travel with Sonnet CRM.  
Every phase has its own clean file, and every task inside has a **plain-English summary**, **exact files**, a **copy-pasteable prompt**, and a **done checklist**.

---

## 1. Current Progress at a Glance

| Phase | Focus | Tasks | Progress | Status | File |
|---|---|---:|---|---|---|
| **Phase 1** | Foundation, Database, Seed & Login/RBAC | 3 | `3 / 3` | Done | [phase-01-foundation-and-auth.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-01-foundation-and-auth.md) |
| **Phase 2** | CRM Layout, Dashboard & 6-Stage Lead Pipeline | 5 | `5 / 5` | Done | [phase-02-core-crm-and-pipeline.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-02-core-crm-and-pipeline.md) |
| **Phase 3** | Public Website Enquiry → CRM Capture | 1 | `1 / 1` | Done | [phase-03-public-enquiry-integration.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-03-public-enquiry-integration.md) |
| **Phase 4** | Staff & User Management (`/crm/users`) | 1 | `1 / 1` | Done | [phase-04-staff-and-users.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-04-staff-and-users.md) |
| **Phase 5** | WhatsApp Cloud API, Webhooks & Drip Sequences | 4 | `4 / 4` | Done | [phase-05-whatsapp-and-drip-automation.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-05-whatsapp-and-drip-automation.md) |
| **Phase 6** | Cleanup, Hardening & UAT Testing | 3 | `0 / 3` | **Next Up** | [phase-06-hardening-qa-and-uat.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-06-hardening-qa-and-uat.md) |
| **Phase 7** | Final Brand UI, Live WhatsApp & Production Launch | 3 | `0 / 3` | Pending | [phase-07-ui-styling-and-launch.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-07-ui-styling-and-launch.md) |

**Overall Completion:** `14 / 20` tasks done (**70%** — all core CRM features & database APIs are built; only hardening, QA, UI styling, and production launch remain).

---

## 2. What To Do Next (Remaining 6 Tasks in Order)

- [ ] **T6.1** — Production cleanup (hide dev login hints in prod, remove unused `CRM_DEMO_*` arrays, migrate `middleware.ts` → `proxy.ts`) → [Open Phase 6](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-06-hardening-qa-and-uat.md)
- [ ] **T6.2** — Fix follow-up overdue/today date calculation to use real current date → [Open Phase 6](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-06-hardening-qa-and-uat.md)
- [ ] **T6.3** — Run full end-to-end UAT & RBAC verification tests → [Open Phase 6](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-06-hardening-qa-and-uat.md)
- [ ] **T7.1** — Upgrade CRM from wireframe styling to final brand UI → [Open Phase 7](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-07-ui-styling-and-launch.md)
- [ ] **T7.2** — Connect live Meta WhatsApp credentials, webhook & cron scheduler → [Open Phase 7](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-07-ui-styling-and-launch.md)
- [ ] **T7.3** — Deploy to production, set up DB backup script & handover guide → [Open Phase 7](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/phase-07-ui-styling-and-launch.md)

---

## 3. Core Architecture Rules (Zero-Conflict Standards)

Always follow these rules across every phase so there are never conflicts with the codebase or SRS:

1. **Single Unified Stack:** Next.js 16 (App Router SSR + `src/app/api/**`) + TypeScript + Prisma + PostgreSQL. No separate Express/Node backend.
2. **Unified Auth & RBAC:** Signed HTTP-only cookie (`tws_crm_session`) with `bcryptjs` passwords in PostgreSQL (`src/lib/crmAuth.ts`).
   - **Admin:** Full access to `/crm/*` and `/cms/*`.
   - **Staff:** Access to `/crm` and `/crm/leads` **only** for leads where `assignedToUserId === user.id`. Blocked (`403`) on `/cms/*`, `/crm/users`, `/crm/sequences`, and unassigned leads.
3. **Database Enums Are Authoritative:** Always match [schema.prisma](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/prisma/schema.prisma) (`EnrollmentStatus`: `ACTIVE | STOPPED | COMPLETED`; `LeadSource`: 6 channels; `LeadStatus`: 6 stages).
4. **Out-of-Scope Guardrail:** Never add online booking engines, payment gateways, customer portals, mobile apps, two-way WhatsApp chat inboxes, ERP accounting, or BI revenue dashboards.

---

## 4. Reference Docs

- [Project Overview](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/project_overview.md)
- [Full Requirements (SRS)](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/requirements.md)
- [CRM Functional Blueprint](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/travel-agency-crm-functional-blueprint.md)
- [CRM Pages & API Structure Blueprint](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/crm-pages-structure-blueprint.md)
- [Prisma Database Schema](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/prisma/schema.prisma)
