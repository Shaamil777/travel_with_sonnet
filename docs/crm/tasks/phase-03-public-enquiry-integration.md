# Phase 3 — Public Website → CRM Capture & Analytics

**Status:** Done (`1 / 1` task complete)  
**Back to:** [Master Roadmap](file:///c:/Users/user/Desktop/Projects/Travel_with_sonnet/docs/crm/tasks/README.md)

---

## Task T3.1 — Public Enquiry Capture & Auto-Drip Enrollment

| Field | Value |
|---|---|
| **Status** | Done |
| **Depends On** | T1.1, T5.1 |
| **Blueprint Ref** | INT-01, CRM-02, CRM-07, ANA-01 |

### What This Task Does
- Connects the public website enquiry form (`/contact` and `/packages/[slug]`) directly to the CRM database and triggers Step 01 of the active drip sequence.

### Files Involved
- `src/app/api/leads/public/route.ts`
- `src/components/public/shared/PackageEnquiryForm.tsx`

### Ready-to-Use Prompt
```text
Connect PackageEnquiryForm (used on /contact and /packages/[slug]) to POST /api/leads/public. Validate the request with publicEnquirySchema, create a Lead with source="WEB_FORM" and status="NEW", append a CREATED LeadActivity entry, enroll the lead in the primary enabled WEB_FORM drip sequence (immediately dispatching Step 01 if delayValue === 0), revalidate /crm and /crm/leads, show a confirmation message, and fire the GA4 form_submission event when window.gtag is available.
```

### Checklist
- [x] Public form submits to `POST /api/leads/public` without requiring login
- [x] Creates `NEW` `WEB_FORM` lead visible immediately in CRM
- [x] Auto-enrolls in active `WEB_FORM` drip sequence and logs Step 01
- [x] Fires GA4 `form_submission` event
