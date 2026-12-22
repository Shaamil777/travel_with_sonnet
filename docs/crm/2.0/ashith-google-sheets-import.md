# Ashith — Module 2.0-A: Google Sheets & Bulk Lead Import + Duplicate Checks

**Assigned To:** Ashith  
**Git Branch:** `feature/v2-ashith-sheets-import` *(branch off `main` after Team Lead merges Schema Prep)*  
**Back to:** [Modules 2.0 Master Plan](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/2.0/README.md)

### Strict Ownership Rules (Do NOT Edit Files Outside This List)
- `src/lib/leadImport.ts`
- `src/app/api/leads/import/preview/route.ts`
- `src/app/api/leads/import/commit/route.ts`
- `src/app/api/leads/import/history/route.ts`
- `src/app/(admin)/crm/leads/import/page.tsx`
- `src/components/crm/import/*`

---

## Task V2-A1 — Google Sheets Link Fetcher, CSV Parser & Duplicate Detection Engine

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | Schema Prep merged to `main` |
| **Target File** | `src/lib/leadImport.ts` |

### What This Task Does
- Converts any Google Sheets share URL (`https://docs.google.com/spreadsheets/d/<ID>/edit#gid=<GID>`) into its direct CSV export URL and fetches the rows cleanly.
- Parses CSV text (handling quoted commas & newlines), normalizes phone numbers and emails, auto-guesses column mappings, and detects both **database duplicates** and **in-file duplicates**.

### Ready-to-Use Prompt
```text
Create src/lib/leadImport.ts for the Travel with Sonnet CRM bulk lead import engine:
1. Write extractGoogleSheetCsvUrl(inputUrl: string): string | null that validates a Google Sheets URL (docs.google.com/spreadsheets/d/<SHEET_ID>...) and converts it to https://docs.google.com/spreadsheets/d/<SHEET_ID>/export?format=csv&gid=<GID> (default gid=0). Reject non-Google-Sheets URLs safely (SSRF guard: only allow https://docs.google.com/spreadsheets/).
2. Write a clean RFC-4180 CSV parser parseCsvText(csvText: string): { headers: string[]; rows: Record<string, string>[] } that handles quoted fields, escaped quotes, CRLF/LF, and skips blank rows.
3. Write normalizePhone(phone: string) (digits only, keeping last 10 digits for comparison) and normalizeEmail(email: string) (trimmed lowercase).
4. Write suggestColumnMapping(headers: string[]) that auto-maps common column names (e.g., "Full Name"/"Name" -> name, "Phone"/"Mobile"/"WhatsApp" -> phone, "Email" -> email, "Destination"/"Package" -> destination, "Travel Date"/"Dates" -> travelDates, "Pax"/"Travelers"/"Group Size" -> numTravelers, "Notes"/"Message" -> additionalDetails).
5. Write analyzeImportRows(rawRows, mapping, existingLeads) that validates each row (name >= 2 chars, phone >= 7 digits, valid email), flags duplicates matching existing PostgreSQL leads by normalized phone OR normalized email, flags duplicates appearing twice inside the same sheet, and returns structured row statuses: VALID, DUPLICATE_DB, DUPLICATE_IN_FILE, INVALID (with exact reason and matchedLeadId).
```

### Checklist
- [ ] Google Sheets URLs convert to CSV export URL with SSRF host whitelist
- [ ] CSV parser handles quoted commas and empty lines
- [ ] Phone & email normalization catches `+91 98450-11223` vs `9845011223` as duplicates
- [ ] Detects both existing DB duplicates and in-sheet duplicates

---

## Task V2-A2 — Bulk Import Preview & History APIs

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-A1 |
| **Target Files** | `src/app/api/leads/import/preview/route.ts`, `src/app/api/leads/import/history/route.ts` |

### What This Task Does
- Lets the UI preview a Google Sheet link or uploaded CSV with duplicate warnings **before** writing anything to PostgreSQL.
- Exposes past import batch logs.

### Ready-to-Use Prompt
```text
Build two Admin-only API routes using requireCrmAdmin() from src/lib/crmAuth.ts:
1. POST /api/leads/import/preview:
   - Accepts JSON { sheetUrl?: string, csvText?: string, fileName?: string, columnMapping?: Record<string, string> }.
   - If sheetUrl is provided, convert via extractGoogleSheetCsvUrl() and fetch with a 10s timeout (return a helpful 400 error if the Google Sheet is private / not shared as "Anyone with the link can view").
   - Enforce a max row limit of 1,000 rows per import batch.
   - Query existing leads' id, name, phone, email from Prisma and run analyzeImportRows().
   - Return { sourceType, sourceLabel, headers, suggestedMapping, totalRows, validCount, duplicateCount, invalidCount, rows } (previewing row status, duplicate match info, and validation errors).
2. GET /api/leads/import/history:
   - Return the latest 20 LeadImportBatch records ordered by createdAt desc.
```

### Checklist
- [ ] Admin-only (`403` for Staff, `401` for unauthenticated)
- [ ] Helpful error message if Google Sheet is private/unreadable
- [ ] 1,000-row safety limit enforced
- [ ] Returns accurate valid, duplicate, and invalid counts

---

## Task V2-A3 — Bulk Import Commit API (Skip / Update / Import Anyway)

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-A2 |
| **Target File** | `src/app/api/leads/import/commit/route.ts` |

### What This Task Does
- Saves validated rows into PostgreSQL `leads`, handles duplicates according to Admin's chosen policy, logs `LeadActivity` and `LeadImportBatch`, and optionally enrolls imported leads in the active drip sequence.

### Ready-to-Use Prompt
```text
Build POST /api/leads/import/commit (Admin-only via requireCrmAdmin()):
- Validate payload with Zod: { sourceType: "GOOGLE_SHEET_LINK" | "CSV_UPLOAD", sourceLabel: string, rows: Array<...>, duplicatePolicy: "SKIP" | "UPDATE" | "IMPORT_ANYWAY", defaultSource: LeadSource (default "OTHER"), assignedToUserId: string | null, enrollInDrip: boolean }.
- Re-run duplicate checks against PostgreSQL at commit time (never trust client-side flags alone).
- For each valid row:
  - If duplicate in DB:
    - SKIP -> increment skippedCount.
    - UPDATE -> update non-empty fields (destination, travelDates, numTravelers, additionalDetails) on the matched Lead and append an EDITED LeadActivity ("Updated via bulk import").
    - IMPORT_ANYWAY -> create a new Lead.
  - If new -> create Lead with status="NEW", source=defaultSource, assignedToUserId, and CREATED LeadActivity ("Imported via Google Sheets / CSV"). If enrollInDrip is true, call enrollLeadInPrimaryDrip().
- Record one LeadImportBatch summary row in PostgreSQL.
- Revalidate /crm, /crm/leads, and /crm/leads/import.
- Return { batch, imported, updated, skipped, failed, rowErrors }.
```

### Checklist
- [ ] Server re-checks duplicates at commit time
- [ ] `SKIP`, `UPDATE`, and `IMPORT_ANYWAY` policies all work accurately
- [ ] `LeadActivity` and `LeadImportBatch` records persisted
- [ ] Revalidates `/crm` and `/crm/leads`

---

## Task V2-A4 — Bulk Import & Google Sheets UI Page (`/crm/leads/import`)

| Field | Value |
|---|---|
| **Status** | Pending |
| **Depends On** | V2-A2, V2-A3 |
| **Target Files** | `src/app/(admin)/crm/leads/import/page.tsx`, `src/components/crm/import/BulkLeadImporter.tsx` |

### What This Task Does
- Builds a clean 3-step Admin wizard on `/crm/leads/import`: (1) Paste Google Sheet link or upload `.csv`, (2) Review column mapping, duplicates, & import options, (3) Commit & view summary + past import history.

### Ready-to-Use Prompt
```text
Build /crm/leads/import (Admin-only Server Component loading active staff and recent LeadImportBatch history from Prisma) and src/components/crm/import/BulkLeadImporter.tsx matching the existing CRM wireframe style (bg-white text-black border-black):
- Step 1 (Source): Tabs for "Paste Google Sheets Link" (with a 1-line tip: set sheet sharing to "Anyone with the link -> Viewer") and "Upload CSV File" (<input type="file" accept=".csv">), plus a "Download Sample CSV Template" button.
- Step 2 (Preview & Duplicate Review): Show summary counters (Total, Ready to Import, Duplicates Found, Invalid Rows), editable column mapping dropdowns, duplicate policy selector (Skip Duplicates [default], Update Existing Lead, Import Anyway), default Lead Source, optional Assign to Staff dropdown, and optional "Enroll imported leads in active drip sequence" checkbox. Display a filterable preview table highlighting [DUPLICATE] and [INVALID] rows with exact reasons.
- Step 3 (Commit & Result): "Import Leads" button with double-submit guard, showing final imported/updated/skipped/failed summary and a "View Leads ->" link.
- Bottom section: Recent Import History table from LeadImportBatch.
```

### Checklist
- [ ] Staff blocked with `403` page on `/crm/leads/import`
- [ ] Both Google Sheet link and CSV file upload work end-to-end
- [ ] Downloadable sample CSV template works
- [ ] Preview highlights duplicates and invalid rows clearly before commit
- [ ] `npx tsc --noEmit` passes cleanly on Ashith's branch
