# Phase 2 — Core CRM Shell, Dashboard & Lead Pipeline

**Status:** Done (`5 / 5` tasks complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T2.1 — Global CRM Layout, Header & Role-Aware Sidebar

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T1.3 |
| **Blueprint Ref** | CRM-01, CRM-04 |

### What This Task Does
- Wraps every `/crm/*` screen in a shared shell with user info, logout, and role-filtered navigation.

### Files Involved
- `src/app/(admin)/crm/layout.tsx`
- `src/components/crm/layout/CrmHeader.tsx`
- `src/components/crm/layout/CrmSidebar.tsx`

### Ready-to-Use Prompt
```text
Create the shared /crm layout in src/app/(admin)/crm/layout.tsx that verifies the authenticated user on the server (redirecting to /login if signed out). Render CrmHeader (brand title, user name + role badge, View Website link, Admin-only CMS link, Logout button) and CrmSidebar driven by CRM_NAV_ITEMS (hiding adminOnly links from Staff).
```

### Checklist
- [x] Unauthenticated visitors redirected to `/login`
- [x] Staff sees only Dashboard and Leads & Pipeline
- [x] Admin sees all 4 nav links + CMS shortcut

---

## Task T2.2 — CRM Dashboard (`/crm`)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T2.1 |
| **Blueprint Ref** | CRM-01, CRM-05 |

### What This Task Does
- Displays real-time lead KPIs, 6-stage pipeline counts, overdue/today follow-ups, and recent activity scoped by role.

### Files Involved
- `src/app/(admin)/crm/page.tsx`
- `src/components/crm/dashboard/CrmDashboardView.tsx`

### Ready-to-Use Prompt
```text
Build /crm backed by PostgreSQL queries scoped strictly by role (Admin sees all leads; Staff sees only assignedToUserId === user.id). Render: (1) scope header + quick action buttons, (2) clickable KPI cards (Total, New, Pending Follow-ups, Overdue Follow-ups, Converted), (3) 6-stage pipeline summary cards linking to /crm/leads?status=<STAGE>, (4) Follow-up Attention Queue (overdue oldest-first + due today), and (5) latest 10 LeadActivity records scoped to permitted leads.
```

### Checklist
- [x] Role-scoped queries for Admin vs Staff
- [x] KPI & pipeline cards link directly to filtered `/crm/leads`
- [x] Follow-up queue and recent activity feed wired to PostgreSQL

---

## Task T2.3 — Leads & 6-Stage Pipeline Workspace (`/crm/leads`)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T2.1 |
| **Blueprint Ref** | CRM-02, CRM-03, CRM-05 |

### What This Task Does
- Provides searchable, filterable lead management with Table View, 6-Column Pipeline Board, inline updates, and CSV export.

### Files Involved
- `src/app/(admin)/crm/leads/page.tsx`
- `src/components/crm/leads/LeadsWorkspace.tsx`
- `src/app/api/leads/route.ts` (`GET`)

### Ready-to-Use Prompt
```text
Build /crm/leads and GET /api/leads backed by PostgreSQL with Table View and 6-Stage Pipeline Board toggle, CSV export of filtered rows, and URL-synced filters (search, stage, source, Admin-only staff filter, follow-up state, created date range). Support inline stage changes (all authorized users) and inline staff assignment (Admin only) via PATCH /api/leads/[id].
```

### Checklist
- [x] Table View and 6-Column Pipeline Board share active filters
- [x] URL query params sync with dashboard links
- [x] CSV export works on filtered leads

---

## Task T2.4 — Add Manual Lead (`/crm/leads/new`)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T2.1, T2.3 |
| **Blueprint Ref** | CRM-02, CRM-04 |

### What This Task Does
- Lets Admin and Staff log offline enquiries (phone, walk-in, referral, social media, other) with Zod validation.

### Files Involved
- `src/app/(admin)/crm/leads/new/page.tsx`
- `src/components/crm/leads/ManualLeadForm.tsx`
- `src/app/api/leads/route.ts` (`POST`)

### Ready-to-Use Prompt
```text
Build /crm/leads/new and POST /api/leads using manualLeadCreateSchema. Auto-assign Staff-created leads to the logged-in Staff user; allow Admins to choose any active staff member or Unassigned. Support optional nextFollowupDate and opt-in enrollment into the primary drip sequence. Log CREATED (and ASSIGNED/FOLLOWUP_SET when applicable) in LeadActivity, guard against double submit, and redirect to /crm/leads/[id].
```

### Checklist
- [x] Zod validation with field-level error display
- [x] Staff-created leads auto-assigned to self
- [x] Activity entries logged in PostgreSQL on creation

---

## Task T2.5 — Lead Detail, Notes & Append-Only Audit Log (`/crm/leads/[id]`)

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T2.3 |
| **Blueprint Ref** | CRM-02, CRM-03, CRM-05, CRM-08 |

### What This Task Does
- Full workspace for one lead: edit details, update stage/staff/follow-up/opt-out, add internal notes, and view append-only history.

### Files Involved
- `src/app/(admin)/crm/leads/[id]/page.tsx`
- `src/components/crm/leads/LeadDetailWorkspace.tsx`
- `src/app/api/leads/[id]/route.ts`
- `src/app/api/leads/[id]/notes/route.ts`

### Ready-to-Use Prompt
```text
Build /crm/leads/[id], GET/PATCH/DELETE /api/leads/[id], and POST /api/leads/[id]/notes. Enforce canAccessLead(user, lead) in both the page and APIs (returning 403 for unassigned leads accessed by Staff). Support editing customer/trip details, stage changes, Admin-only assignment & deletion, follow-up date, WhatsApp opt-out toggle, and append-only internal notes. Automatically stop any active drip enrollment and log DRIP_STOPPED whenever status becomes CONVERTED or LOST or isOptedOut is enabled.
```

### Checklist
- [x] Strict `403` isolation for Staff on unassigned leads
- [x] Append-only `LeadActivity` audit timeline (no edit/delete)
- [x] Auto-stop drip enrollments on `CONVERTED`, `LOST`, or `OPT_OUT`
