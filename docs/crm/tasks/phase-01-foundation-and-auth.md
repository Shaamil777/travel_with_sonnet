# Phase 1 — Foundation, Database, Seed & Unified Auth

**Status:** Done (`3 / 3` tasks complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T1.1 — PostgreSQL Schema, Indexes & Shared CRM Libraries

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | None |
| **Blueprint Ref** | Data Model (Section 6), NFR-7.4 |

### What This Task Does
- Defines all CRM tables, enums, and query indexes in PostgreSQL via Prisma.
- Creates one central place for CRM stages, sources, templates, validation schemas, and serializers.

### Files Involved
- `prisma/schema.prisma`
- `src/lib/prisma.ts`
- `src/lib/crmConstants.ts`
- `src/lib/crmValidation.ts`
- `src/lib/crmSerializers.ts`

### Ready-to-Use Prompt
```text
Set up the unified PostgreSQL Prisma schema for the Travel with Sonnet CRM (User, Lead, LeadActivity, WhatsAppMessage, DripSequence, DripStep, SequenceEnrollment) with query indexes on Lead(assignedToUserId, status, nextFollowupDate, createdAt), LeadActivity(leadId, createdAt), WhatsAppMessage(leadId, sentAt), and SequenceEnrollment(status + nextRunTime, leadId). Create a singleton PrismaClient in src/lib/prisma.ts, shared CRM enums/labels/templates in src/lib/crmConstants.ts, Zod validation schemas in src/lib/crmValidation.ts, and database-to-UI serializers in src/lib/crmSerializers.ts.
```

### Checklist
- [x] Prisma schema & indexes defined and generated
- [x] Singleton `PrismaClient` configured
- [x] Shared constants, Zod validators, and serializers created

---

## Task T1.2 — Development Database Seed Script

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T1.1 |
| **Blueprint Ref** | Pages Blueprint Section 5 |

### What This Task Does
- Populates PostgreSQL with realistic Admin, Staff, sample leads, and the baseline 3-step drip sequence so every workflow can be tested immediately.

### Files Involved
- `prisma/seed.ts`

### Ready-to-Use Prompt
```text
Write an idempotent Prisma seed script at prisma/seed.ts that upserts 1 Admin (admin@travelsonnet.com), 2 active Staff accounts (ananya@travelsonnet.com, rahul@travelsonnet.com) with bcrypt-hashed passwords, the baseline 3-step WEB_FORM WhatsApp drip sequence (0h acknowledgement, 24h itinerary assistance, 72h offer/callback), and realistic sample leads across all 6 stages split between staff accounts (including an overdue follow-up and an opted-out lead).
```

### Checklist
- [x] Idempotent upserts (safe to run multiple times)
- [x] Admin + 2 Staff accounts seeded
- [x] Baseline 3-step drip sequence and sample leads seeded

---

## Task T1.3 — Unified Authentication & Role-Based Access Control (RBAC)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T1.1, T1.2 |
| **Blueprint Ref** | CRM-04, INT-02, NFR-7.1 |

### What This Task Does
- Authenticates Admin and Staff users with `bcryptjs` and a signed HTTP-only cookie (`tws_crm_session`).
- Protects all `/crm/*` and `/cms/*` pages and APIs, blocking Staff from CMS and unassigned leads.

### Files Involved
- `src/lib/crmAuth.ts`
- `src/lib/auth.ts`
- `src/middleware.ts`
- `src/app/login/page.tsx`
- `src/components/crm/auth/LoginForm.tsx`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/auth/me/route.ts`
- `src/app/(admin)/cms/layout.tsx`

### Ready-to-Use Prompt
```text
Implement unified authentication and RBAC for /crm and /cms using bcryptjs password verification and an HMAC-SHA256 signed HTTP-only cookie (tws_crm_session, 7-day expiry, requiring AUTH_SECRET/NEXTAUTH_SECRET in production). Provide getCurrentCrmUser(), requireCrmUser(), requireCrmAdmin(), and canAccessLead(user, lead) in src/lib/crmAuth.ts that re-verify ACTIVE status in PostgreSQL on every request. Build /login and /api/auth/{login,logout,me}, add route protection for /crm/* and /cms/*, and update CMS layout + src/lib/auth.ts so Staff users get 403 on all CMS routes.
```

### Checklist
- [x] Login, logout, and `/api/auth/me` working with PostgreSQL
- [x] Inactive users rejected on login and API calls
- [x] Staff blocked (`403`) from `/cms/*` and Admin-only APIs
