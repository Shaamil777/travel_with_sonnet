# Phase 6 — Cleanup, Hardening & UAT Testing

**Status:** Next Up (`0 / 3` tasks complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T6.1 — Production Auth, Proxy & Dead-Code Cleanup

| Field | Value |
|---|---|
| **Status** | Pending |
| **Priority** | High |
| **Depends On** | T4.1, T5.4 |
| **Blueprint Ref** | NFR-7.1, NFR-7.4 |

### What This Task Does
- Removes leftover dev-only demo data arrays (`CRM_DEMO_*`), hides seeded login credentials in production, migrates `middleware.ts` to Next.js 16's `proxy.ts`, and tightens `?next=` redirect safety.

### Files Involved
- `src/components/crm/auth/LoginForm.tsx`
- `src/app/login/page.tsx`
- `src/data/crm.ts`
- `src/middleware.ts` → `src/proxy.ts`

### Ready-to-Use Prompt
```text
Perform production-readiness cleanup on the Travel with Sonnet CRM without changing any database schema or API contract:
1. Pass a server-side showDevHints={process.env.NODE_ENV !== "production"} prop from src/app/login/page.tsx into LoginForm.tsx so seeded demo credentials are never rendered in production.
2. Remove all unused CRM_DEMO_* hardcoded arrays from src/data/crm.ts while keeping the exported TypeScript interfaces intact.
3. Migrate src/middleware.ts to Next.js 16's src/proxy.ts convention (resolving the next build deprecation warning) while preserving identical /crm/* and /cms/* cookie redirect behavior.
4. Ensure ?next= redirect handling on /login only allows safe relative paths starting with /crm or /cms (rejecting protocol-relative URLs like //evil.com).
5. Run npx tsc --noEmit and confirm zero TypeScript errors.
```

### Checklist
- [ ] Demo credentials box hidden when `NODE_ENV === "production"`
- [ ] Zero `CRM_DEMO_*` arrays left in `src/`
- [ ] `middleware.ts` migrated cleanly to `proxy.ts`
- [ ] `?next=` redirect validated against open-redirect patterns
- [ ] `npx tsc --noEmit` passes with 0 errors

---

## Task T6.2 — Dynamic Follow-up Reference Date Fix

| Field | Value |
|---|---|
| **Status** | Pending |
| **Priority** | High |
| **Depends On** | T2.2, T2.3 |
| **Blueprint Ref** | CRM-01, CRM-05 |

### What This Task Does
- Replaces the static default date (`"2026-12-17"`) in `getFollowupState()` with today's real date so `OVERDUE`, `TODAY`, and `UPCOMING` badges stay accurate every day without hydration mismatches.

### Files Involved
- `src/lib/crmConstants.ts`
- `src/app/(admin)/crm/page.tsx` & `src/components/crm/dashboard/CrmDashboardView.tsx`
- `src/app/(admin)/crm/leads/page.tsx` & `src/components/crm/leads/LeadsWorkspace.tsx`
- `src/app/(admin)/crm/leads/[id]/page.tsx` & `src/components/crm/leads/LeadDetailWorkspace.tsx`

### Ready-to-Use Prompt
```text
Fix getFollowupState() in src/lib/crmConstants.ts so it no longer defaults referenceDate to the hardcoded "2026-12-17". Default it to new Date().toISOString().slice(0, 10), and pass a server-computed todayIso string from the Server Components (/crm, /crm/leads, /crm/leads/[id]) into their client views so SSR and client rendering always agree with zero hydration warnings. Keep CONVERTED and LOST leads returning "NONE".
```

### Checklist
- [ ] No hardcoded `"2026-12-17"` reference date left in `crmConstants.ts`
- [ ] `TODAY`, `OVERDUE`, and `UPCOMING` badges compute accurately against today
- [ ] Zero React hydration mismatch warnings

---

## Task T6.3 — End-to-End QA & SRS UAT Verification

| Field | Value |
|---|---|
| **Status** | Pending |
| **Priority** | High |
| **Depends On** | T6.1, T6.2 |
| **Blueprint Ref** | Functional Blueprint Section 8 (All 5 UAT Scenarios) |

### What This Task Does
- Tests every critical CRM flow end-to-end against PostgreSQL, fixes any edge-case bugs found, and documents pass/fail proof in a UAT report.

### Files Involved
- `docs/crm/tasks/uat-verification-report.md` (new report)
- Any CRM files where bugs are discovered

### Ready-to-Use Prompt
```text
Run a full end-to-end UAT & RBAC verification of the Travel with Sonnet CRM against PostgreSQL and record results in docs/crm/tasks/uat-verification-report.md:
1. UAT-01 (Public Enquiry -> CRM & Drip): Submit the public enquiry form -> verify NEW WEB_FORM lead created, CREATED + DRIP_ENROLLED + WHATSAPP_SENT logged, Step 01 stored, and GA4 form_submission fires.
2. UAT-02 (Staff Data Isolation): Sign in as Staff (ananya@travelsonnet.com) -> verify only assigned leads appear on /crm and /crm/leads; confirm 403 on another staff's lead URL/API and 403 on /cms, /crm/users, /crm/sequences.
3. UAT-03 (Drip Auto-Stop): Change an enrolled lead to CONVERTED, LOST, or isOptedOut=true -> verify active enrollment becomes STOPPED with matching stopReason, nextRunTime=null, and DRIP_STOPPED logged.
4. UAT-04 (Idempotent Runner & Webhook): Trigger POST /api/sequences/run twice on a due enrollment -> verify Step 02 sends only once; test POST /api/webhooks/whatsapp (DELIVERED, READ) -> verify DB updates persist.
5. UAT-05 (Admin User Lifecycle): Create a Staff user, sign in as them, reset password, deactivate them, and verify immediate session rejection.
Fix any issues found and confirm npx tsc --noEmit and npm run build pass.
```

### Checklist
- [ ] UAT-01 (Public Enquiry → CRM & Drip) passed
- [ ] UAT-02 (Staff Data Isolation & 403 guards) passed
- [ ] UAT-03 (Drip Auto-Stop on Converted/Lost/Opt-out) passed
- [ ] UAT-04 (Idempotent Runner & Webhook Delivery Status) passed
- [ ] UAT-05 (Admin User CRUD, Password Reset & Deactivation) passed
- [ ] `docs/crm/tasks/uat-verification-report.md` written
