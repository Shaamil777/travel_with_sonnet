# Travel Agency CRM — Pages & Screens Structure Blueprint

**Project:** Travel with Sonnet (`travelsonnet.com`)  
**Source Alignment:** [travel-agency-crm-functional-blueprint.md](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/travel-agency-crm-functional-blueprint.md) & [schema.prisma](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/prisma/schema.prisma)  
**UI Phase:** Wireframe-first (`bg-white`, `text-black`, `border-black`) — matching the Public Website and CMS so functionality, RBAC, and automation are verified before visual styling.  
**Architecture Principle:** Modular, config-driven (no hardcoded stages, sources, templates, or nav labels scattered across JSX), and practical — no over-engineered abstractions.

---

## 1. CRM Route Map & Access Matrix

| # | Route | Screen Name | Blueprint Module(s) | Admin | Staff |
|---|---|---|---|---|---|
| 0 | `/login` | CRM Sign-In | Auth / CRM-04 | Public | Public |
| 1 | `/crm` | CRM Dashboard | CRM-01, CRM-05 | All leads | Assigned leads only |
| 2 | `/crm/leads` | Leads & 6-Stage Pipeline | CRM-02, CRM-03, CRM-05 | All leads | Assigned leads only |
| 3 | `/crm/leads/new` | Add Manual Lead | CRM-02 | Yes (assign any staff) | Yes (auto-assigned to self) |
| 4 | `/crm/leads/[id]` | Lead Detail Workspace | CRM-02, 03, 05, 06, 07, 08 | Any lead | Only if `assignedToUserId === user.id` |
| 5 | `/crm/sequences` | WhatsApp Drip Sequences | CRM-07 | Full CRUD & monitor | Blocked (`403`) |
| 6 | `/crm/users` | Staff & User Management | CRM-04 | Full CRUD & password reset | Blocked (`403`) |
| — | `/cms/*` | Custom CMS (Existing) | INT-02 | Full access | Blocked (`403`) |

---

## 2. Global CRM Shell (`src/app/(admin)/crm/layout.tsx`)

Shared layout wrapping every `/crm/*` route.

### Sections
1. **Top Header Bar**
   - Brand label: `Travel with Sonnet — CRM`
   - Current user badge: `{user.name} ({user.role})`
   - Quick links: `View Website →` (opens `/`), `CMS →` (Admin only), `Logout` button (`POST /api/auth/logout` → redirects to `/login`).
2. **Left Navigation Sidebar** (driven by `CRM_NAV_ITEMS` in `src/lib/crmConstants.ts`)
   - `01 / Dashboard` (`/crm`) — Admin & Staff
   - `02 / Leads & Pipeline` (`/crm/leads`) — Admin & Staff
   - `03 / Drip Sequences` (`/crm/sequences`) — Admin only
   - `04 / Staff & Users` (`/crm/users`) — Admin only
3. **Main Content Area**
   - Consistent padding, `bg-white text-black`, active page header + content.

---

## 3. Screen-by-Screen Section Breakdown

---

### Screen 0: CRM Login (`/login`)

**Purpose:** Authenticate Admin and Staff accounts using `bcryptjs` password verification and issue a signed HTTP-only session cookie.

| Section | Contents & Fields | Behavior / Rules |
|---|---|---|
| **01 / Brand & Title** | `Travel with Sonnet` · `CRM & Operations Sign In` | Plain centered wireframe card (`max-w-md`). |
| **02 / Login Form** | - Email Address (`email`, required)<br>- Password (`password`, required, with Show/Hide toggle)<br>- `Sign In` submit button | Validates via Zod; calls `POST /api/auth/login`. Displays inline error for invalid credentials or deactivated (`INACTIVE`) accounts. |
| **03 / Post-Login Redirect** | Automatic redirect | Redirects to `?next=` target if valid internal `/crm` path, otherwise `/crm`. If already authenticated, redirects immediately to `/crm`. |

---

### Screen 1: CRM Dashboard (`/crm`)

**Blueprint:** `CRM-01` (Dashboard), `CRM-05` (Follow-up Indicators)  
**Data Scope:** Admin sees aggregate across all leads; Staff sees only leads where `assignedToUserId === user.id`.

| Section | Contents & Elements | Interactions & Rules |
|---|---|---|
| **01 / Header & Quick Actions** | - Eyebrow: `01 / CRM Dashboard`<br>- Heading: `Sales & Enquiry Overview`<br>- Scope note: `Viewing all agency leads` (Admin) or `Viewing your assigned leads` (Staff)<br>- Buttons: `+ Add Manual Lead` (`/crm/leads/new`), `View Overdue Follow-ups` (`/crm/leads?followup=overdue`) | Quick navigation into daily operations. |
| **02 / Primary KPI Strip** | 4–5 summary cards:<br>- **Total Leads**<br>- **New Enquiries** (`NEW`)<br>- **Pending Follow-ups** (due today or upcoming)<br>- **Overdue Follow-ups** (past `nextFollowupDate`, not Converted/Lost)<br>- **Converted** (`CONVERTED`) | Clicking any KPI card navigates to `/crm/leads` with the corresponding filter pre-applied. |
| **03 / 6-Stage Sales Pipeline Summary** | 6 stage cards in order from `LEAD_STAGES`:<br>1. `New`<br>2. `Contacted`<br>3. `Follow-up`<br>4. `Interested`<br>5. `Converted`<br>6. `Lost`<br>Each shows exact lead count. | Clicking any stage opens `/crm/leads?status=<STAGE>`. |
| **04 / Follow-up Attention Queue** | Compact list of up to 8 leads needing action:<br>- **Overdue** leads (sorted oldest first, marked `[OVERDUE]`)<br>- **Due Today** leads (marked `[TODAY]`)<br>Shows: Customer Name, Destination, Stage, Follow-up Date, Assigned Staff (Admin), `Open Lead →` link. | Empty state: `"No overdue or due-today follow-ups."` |
| **05 / Recent Activity Feed** | Latest 10 `LeadActivity` entries (append-only audit log):<br>- Timestamp, Activity Type (`Note`, `Status Change`, `Assignment`, `WhatsApp Sent`, `Drip Enrolled/Stopped`), Description, Actor Name, link to `/crm/leads/[id]`. | Scoped strictly to leads the logged-in user is permitted to access. |

---

### Screen 2: Leads & Sales Pipeline Workspace (`/crm/leads`)

**Blueprint:** `CRM-02` (Lead Management), `CRM-03` (Sales Pipeline), `CRM-05` (Follow-up & Reminders)  
**Data Scope:** Admin sees all leads; Staff sees only assigned leads.

| Section | Contents & Elements | Interactions & Rules |
|---|---|---|
| **01 / Page Header & View Switcher** | - Heading: `Leads & Sales Pipeline`<br>- View Toggle buttons: `Table View` \| `Pipeline Board`<br>- Actions: `+ Add Manual Lead` (`/crm/leads/new`), `Export CSV` (exports currently filtered leads) | View toggle switches smoothly between table and 6-column pipeline board without losing active filters. |
| **02 / Search & Multi-Filter Bar** | - **Search input:** customer name, phone, email, destination<br>- **Stage filter:** All / New / Contacted / Follow-up / Interested / Converted / Lost<br>- **Source filter:** All / Web Form / Phone Call / Walk-in / Referral / Social Media / Other<br>- **Assigned Staff filter** *(Admin only)*: All / Unassigned / list of active staff<br>- **Follow-up filter:** All / Overdue / Due Today / Upcoming / No Follow-up<br>- **Date Range:** `From` date & `To` date (filters `createdAt`)<br>- **Result count** + `Reset Filters` button | Filters sync with URL query params (`?status=...&followup=...`) so dashboard links and refreshes preserve state. |
| **03A / Table View** | Columns:<br>1. **Customer** (Name, Phone, Email)<br>2. **Trip Interest** (Destination, Travel Dates, Group Size)<br>3. **Source** (`Web Form`, `Phone Call`, etc.)<br>4. **Stage** (inline `<select>` to change status immediately)<br>5. **Assigned To** (Admin: inline staff `<select>`; Staff: read-only name)<br>6. **Next Follow-up** (Date + `[OVERDUE]` / `[TODAY]` tag)<br>7. **WhatsApp** (`Opted Out` badge if `isOptedOut`)<br>8. **Created** (date)<br>9. **Actions** (`Open →` link to `/crm/leads/[id]`) | Inline stage change to `Converted` or `Lost` triggers backend auto-stop of any active drip sequence and logs `STATUS_CHANGED` + `DRIP_STOPPED`. |
| **03B / 6-Stage Pipeline Board View** | 6 horizontal columns (`New`, `Contacted`, `Follow-up`, `Interested`, `Converted`, `Lost`), each showing column count.<br>Each **Lead Card** shows:<br>- Customer Name & Phone<br>- Destination & Group Size<br>- Follow-up indicator (`[OVERDUE]` / `[TODAY]` / date)<br>- Assigned staff name<br>- Quick `Move to stage` `<select>` + `Open →` link | Clean, accessible wireframe board (keyboard & click friendly, no fragile drag-only dependency). |
| **04 / Empty State** | Shown when `filtered.length === 0` | `"No leads match your current filters."` + `Clear Filters` button (or `+ Add Manual Lead` if DB has 0 leads). |

---

### Screen 3: Add Manual Lead (`/crm/leads/new`)

**Blueprint:** `CRM-02` (Manual Lead Capture for phone, walk-in, and offline enquiries)

| Section | Contents & Fields | Validation & Rules |
|---|---|---|
| **01 / Breadcrumb & Header** | `CRM / Leads / Add Manual Lead` + `← Back to Leads` link | Standard navigation header. |
| **02 / Customer Information** | - Customer Name * (min 2 chars)<br>- Phone Number * (valid phone, 7–20 chars)<br>- Email Address * (valid email) | Inline Zod validation + top validation summary (`data-testid="validation-errors"`). |
| **03 / Travel & Enquiry Details** | - Target Destination (optional, text)<br>- Travel Dates / Requirements (optional, text)<br>- Group Size / Number of Travelers (optional, positive integer)<br>- Enquiry Details / Notes (optional, textarea) | Matches `Lead` model in `prisma/schema.prisma`. |
| **04 / CRM Routing & Follow-up** | - Source Channel * (`Phone Call`, `Walk-in`, `Referral`, `Social Media`, `Other` — excludes `Web Form` by default or allows selection)<br>- Initial Stage (default `New`)<br>- Assign to Staff *(Admin only: dropdown of active staff + Unassigned; Staff: auto-assigned to logged-in staff)*<br>- Next Follow-up Date (optional date/datetime)<br>- Checkbox: `Enroll in active primary WhatsApp drip sequence` (default unchecked for manual leads, opt-in) | Prevents accidental automated messages for offline leads unless intended. |
| **05 / Action Bar** | `Cancel` (`/crm/leads`), `Create Lead` (with double-submit `useRef` guard) | Calls `POST /api/leads`, logs `CREATED` (and `ASSIGNED` if assigned), resets form, and redirects to `/crm/leads/[id]`. |

---

### Screen 4: Lead Detail Workspace (`/crm/leads/[id]`)

**Blueprint:** `CRM-02`, `CRM-03`, `CRM-05`, `CRM-06`, `CRM-07`, `CRM-08`  
**RBAC:** Strict backend check — if Staff tries to view a lead where `lead.assignedToUserId !== user.id`, returns `403` and renders Access Denied.

| Section | Contents & Elements | Interactions & Rules |
|---|---|---|
| **01 / Header & Quick Controls** | - Breadcrumb: `CRM / Leads / {lead.name}`<br>- Customer Name, Phone, Email, Source badge, Created timestamp<br>- **Pipeline Stage `<select>`** (`New` → `Lost`) with `Update Stage` / instant save<br>- **Assigned Staff `<select>`** *(Admin only; read-only badge for Staff)*<br>- **WhatsApp Opt-out checkbox/button** (`Opted Out` vs `Opted In`)<br>- `← Back to Leads` button | Changing stage to `Converted` or `Lost`, or enabling `WhatsApp Opt-out`, immediately stops any `ACTIVE` drip enrollment with reason `CONVERTED`, `LOST`, or `OPT_OUT` and logs it in `LeadActivity`. |
| **02 / Customer & Trip Details (Editable)** | Editable form for:<br>- Customer Name, Phone, Email<br>- Destination, Travel Dates, Number of Travelers<br>- Enquiry Details<br>- `Save Changes` button | Calls `PATCH /api/leads/[id]` and records `EDITED` in activity log. |
| **03 / Follow-up & Reminder Panel** | - Current follow-up status badge (`Overdue`, `Due Today`, `Scheduled`, `Not Set`)<br>- `Next Follow-up Date` date/time input<br>- `Save Follow-up` & `Clear` buttons | Updates `nextFollowupDate` and appends `FOLLOWUP_SET` to activity timeline. |
| **04 / WhatsApp Drip Sequence Panel** | Displays active or latest `SequenceEnrollment`:<br>- Sequence Name & Enrollment Status (`ACTIVE`, `PAUSED`, `COMPLETED`, `STOPPED`)<br>- Current Step reached (`Step X of Y`)<br>- Next scheduled execution time (`nextRunTime`)<br>- Stop Reason (if stopped: `CONVERTED`, `LOST`, `OPT_OUT`, `MANUAL`, `COMPLETED`)<br>- **Admin Controls:** Enroll in Sequence dropdown + `Enroll`, `Pause` / `Resume`, `Stop / Remove from Automation` | Directly satisfies CRM-07 visibility & manual stop/ineligibility requirements. |
| **05 / Outbound WhatsApp Messaging Panel** | - **Opt-out guard banner:** If `isOptedOut === true`, sending is disabled with clear explanation.<br>- **Template Selector:** Dropdown of approved Meta templates (defined in `crmConstants.ts`)<br>- **Message Preview:** Rendered template preview with lead's Name & Destination<br>- `Send WhatsApp Template` button<br>- **Message Log Table/List:** All `WhatsAppMessage` records for this lead (Template Name, Payload, External ID, Delivery Status: `SENT` / `DELIVERED` / `READ` / `FAILED`, Failure Reason, Sent Timestamp)<br>- *(Sandbox mode only)* Quick `Simulate Delivered / Read` webhook test button for QA | Calls `POST /api/whatsapp/send`, uses Meta Cloud API when configured or Sandbox mode when credentials are absent, retries on failure, logs `WHATSAPP_SENT` in `LeadActivity`. |
| **06 / Internal Notes & Append-Only Activity Timeline** | - **Add Internal Note Form:** Textarea + `Add Note` button (`POST /api/leads/[id]/notes`)<br>- **Activity Filter** (All / Notes / Status / Assignments / WhatsApp / Drip)<br>- **Chronological Timeline (newest first, append-only):** Cannot edit or delete past entries. Shows icon/type tag, description, actor name (`System` or `User.name`), and formatted timestamp. | Satisfies CRM-08 append-only audit requirement. |

---

### Screen 5: Automated WhatsApp Drip Sequences (`/crm/sequences` — Admin Only)

**Blueprint:** `CRM-07`  
**RBAC:** Admin only. Staff redirected / shown `403 Restricted Access`.

| Section | Contents & Elements | Interactions & Rules |
|---|---|---|
| **01 / Header & Runner Controls** | - Eyebrow: `03 / Automation`<br>- Heading: `WhatsApp Drip Sequences`<br>- Status badge: `WhatsApp Mode: Sandbox (Mock)` or `Meta Cloud API (Live)`<br>- Button: `Run Due Steps Now` (triggers `POST /api/sequences/run` idempotently and shows how many steps dispatched/skipped) | Lets admins test and verify scheduled execution on demand; same endpoint can be triggered by cron in production. |
| **02 / Sequences List** | List of configured `DripSequence` records:<br>- Sequence Name, Description, Trigger Event (`WEB_FORM`, `MANUAL`, `STATUS_CHANGE`)<br>- Status badge (`ENABLED` / `DISABLED`) + quick `Enable / Disable` button<br>- Step summary (e.g. `3 steps: 0h → 24h → 72h`)<br>- Active enrollments count<br>- Actions: `Edit`, `Delete` | Baseline seeded sequence: **"New Web Enquiry Follow-up"** (`WEB_FORM`, Enabled):<br>- Step 1: Immediate (`0 hours`) — Enquiry Acknowledgement<br>- Step 2: `24 hours` — Itinerary & Package Assistance<br>- Step 3: `72 hours` — Offer & Callback Encouragement |
| **03 / Create & Edit Sequence + Step Builder** | - Sequence Name *, Description, Trigger Event, Active (`ENABLED`/`DISABLED`)<br>- **Dynamic Steps List:**<br>  - Step Number (auto-ordered)<br>  - Step Name (e.g. `Immediate Acknowledgement`)<br>  - Delay Value (integer ≥ 0) + Delay Unit (`MINUTES`, `HOURS`, `DAYS`)<br>  - Approved WhatsApp Template selector<br>  - Stop checkboxes: `Stop if Converted`, `Stop if Lost`, `Stop if Opted Out`<br>  - `Move Up`, `Move Down`, `Remove Step`, `+ Add Step`<br>- `Save Sequence` / `Cancel Edit` buttons | Validates at least 1 step, non-negative delays, and valid template name. |
| **04 / Enrollment Monitor Table** | Shows all `SequenceEnrollment` records across leads:<br>- Lead Name (link to `/crm/leads/[id]`), Sequence Name, Current Step, Next Run Time, Enrollment Status (`ACTIVE` / `PAUSED` / `COMPLETED` / `STOPPED`), Stop Reason<br>- Filter by Status (`All` / `ACTIVE` / `STOPPED` / `COMPLETED`)<br>- Action: `Stop` button on active enrollments | Gives full operational visibility over automation without leaving the page. |

---

### Screen 6: Staff & User Management (`/crm/users` — Admin Only)

**Blueprint:** `CRM-04`  
**RBAC:** Admin only. Staff shown `403 Restricted Access`.

| Section | Contents & Elements | Interactions & Rules |
|---|---|---|
| **01 / Page Header & KPIs** | - Eyebrow: `04 / Team & Access`<br>- Heading: `Staff & User Management`<br>- Counts: Total Users, Active Admins, Active Staff | Quick team overview. |
| **02 / Search & Filter Bar** | - Search by name or email<br>- Role filter (`All` / `ADMIN` / `STAFF`)<br>- Status filter (`All` / `ACTIVE` / `INACTIVE`)<br>- `Reset Filters` | Filters user table client-side / live. |
| **03 / Users Table** | Columns:<br>1. Name & Email<br>2. Role (`ADMIN` / `STAFF`)<br>3. Status (`ACTIVE` / `INACTIVE`)<br>4. Assigned Leads count<br>5. Last Login & Created Date<br>6. Actions: `Edit`, `Reset Password`, `Deactivate` / `Activate` | Admin cannot deactivate their own currently logged-in account (safety guard). Deactivated staff are immediately rejected on login and API calls. |
| **04 / Add / Edit User Form** | - Full Name *<br>- Email Address * (unique)<br>- Role * (`STAFF` or `ADMIN`)<br>- Password * (required on create, min 8 chars; hashed with `bcryptjs`)<br>- Status (`ACTIVE` / `INACTIVE`)<br>- `Create User` / `Update User` + `Cancel` | Inline validation + duplicate email handling (`409`). |
| **05 / Reset Password Panel** | Inline/modal panel when clicking `Reset Password` on a user:<br>- Target user name & email<br>- New Password * (min 8 chars) + Confirm Password *<br>- `Save New Password` & `Cancel` | Calls `PATCH /api/users/[id]` with new password hash. |

---

### Screen 7: Public Website → CRM Capture (`INT-01`)

**Affected Public Files:**
- [PackageEnquiryForm.tsx](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/src/components/public/shared/PackageEnquiryForm.tsx) (used on `/contact` and `/packages/[slug]`)

**Flow on Submit:**
1. Validates fields (`name`, `phone`, `email`, `destination`, `travelDates`, `numTravelers`, `additionalDetails`).
2. Sends `POST /api/leads/public`.
3. Backend creates `Lead` with `status: "NEW"`, `source: "WEB_FORM"`.
4. Logs `LeadActivity` (`CREATED`).
5. Finds the active `WEB_FORM` `DripSequence`, creates an `ACTIVE` `SequenceEnrollment`, and if Step 1 has `delayValue === 0`, dispatches Step 1 immediately (idempotently) and logs `DRIP_ENROLLED` + `WHATSAPP_SENT`.
6. Frontend displays confirmation message and fires GA4 `form_submission` event (if `window.gtag` is present).

---

## 4. Clean, Non-Over-Engineered Code Structure

```text
src/
├── lib/
│   ├── prisma.ts                  # Singleton PrismaClient for PostgreSQL
│   ├── crmConstants.ts            # Single source of truth: stages, sources, templates, nav, labels
│   ├── crmAuth.ts                 # bcryptjs verify, signed HTTP-only cookie, requireCrmUser/requireAdmin/canAccessLead
│   ├── crmValidation.ts           # Zod schemas for auth, leads, notes, users, WhatsApp, sequences
│   ├── whatsapp.ts                # Meta Cloud API client + automatic Sandbox/Mock fallback + retry
│   └── dripEngine.ts              # Auto-enroll, auto-stop (Converted/Lost/Opt-out), idempotent step runner
│
├── components/crm/
│   ├── layout/
│   │   ├── CrmSidebar.tsx
│   │   └── CrmHeader.tsx
│   ├── dashboard/
│   │   └── CrmDashboardView.tsx
│   ├── leads/
│   │   ├── LeadsWorkspace.tsx     # Filters + Table View + 6-Stage Pipeline Board + CSV export
│   │   ├── ManualLeadForm.tsx
│   │   ├── LeadDetailWorkspace.tsx
│   │   ├── LeadActivityTimeline.tsx
│   │   └── LeadWhatsAppPanel.tsx
│   ├── sequences/
│   │   └── SequencesManager.tsx   # Sequence list + step builder + enrollment monitor
│   └── users/
│       └── UsersManager.tsx       # Users table + add/edit + reset password
│
└── app/
    ├── login/page.tsx
    ├── (admin)/crm/
    │   ├── layout.tsx
    │   ├── page.tsx               # Dashboard
    │   ├── leads/
    │   │   ├── page.tsx           # Leads & Pipeline
    │   │   ├── new/page.tsx       # Add Manual Lead
    │   │   └── [id]/page.tsx      # Lead Detail Workspace
    │   ├── sequences/page.tsx     # Drip Sequences (Admin)
    │   └── users/page.tsx         # Staff & Users (Admin)
    └── api/
        ├── auth/
        │   ├── login/route.ts
        │   ├── logout/route.ts
        │   └── me/route.ts
        ├── leads/
        │   ├── public/route.ts    # Public enquiry capture
        │   ├── route.ts           # List + manual create
        │   └── [id]/
        │       ├── route.ts       # Get, update, assign, stage, opt-out
        │       ├── notes/route.ts # Append internal note
        │       └── enrollment/route.ts # Admin enroll/pause/stop
        ├── users/
        │   ├── route.ts           # List + create (Admin)
        │   └── [id]/route.ts      # Update, reset password, toggle active (Admin)
        ├── whatsapp/
        │   └── send/route.ts      # Send approved template
        ├── webhooks/
        │   └── whatsapp/route.ts  # Meta verification + delivery status callbacks
        └── sequences/
            ├── route.ts           # List + create (Admin)
            ├── [id]/route.ts      # Update, toggle, delete (Admin)
            └── run/route.ts       # Idempotent due-step runner
```

---

## 5. Seeded Development Data (`prisma/seed.ts`)

To test every workflow immediately after `prisma db push`:
1. **Demo Admin:** `admin@travelsonnet.com` / `Admin@1234` (`ADMIN`, `ACTIVE`)
2. **Demo Staff 1:** `ananya@travelsonnet.com` / `Staff@1234` (`STAFF`, `ACTIVE`)
3. **Demo Staff 2:** `rahul@travelsonnet.com` / `Staff@1234` (`STAFF`, `ACTIVE`)
4. **Baseline Drip Sequence:** `"New Web Enquiry Follow-up"` (`WEB_FORM`, `ENABLED`) with the 3 SRS steps (`0h`, `24h`, `72h`).
5. **Sample Leads:** 4–6 realistic sample leads across stages (`New`, `Contacted`, `Follow-up`, `Interested`, `Converted`, `Lost`), including an overdue follow-up and leads split across Staff 1 and Staff 2 so RBAC isolation is testable immediately.

---

## 6. Excluded / Out-of-Scope (Per SRS Baseline)

To keep the build focused and prevent scope creep:
- No flight/hotel/package booking engine or payment gateway
- No full two-way WhatsApp chat inbox (outbound approved templates + delivery status logs only)
- No email/push/calendar reminder sync
- No round-robin auto-assignment or BI/revenue forecasting dashboards
