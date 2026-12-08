# Project Overview: Travel Agency Website, CMS, CRM & WhatsApp Automation Platform

| Field | Detail |
|---|---|
| Client | Travel Agency |
| Vendor | Hustlify Digital |
| Version | 1.0 (draft for client–vendor review) |
| Date | 29 November 2026 |
| Investment | ₹40,000 one-time build fee (GST applicability to be confirmed) |
| Source | Hustlify Digital project proposal and the Project Plan & SRS PDF |

---

## 1. Objective

Deliver one connected digital platform for a modern travel agency. It combines:

- A responsive, conversion-focused **public website**
- A no-code **CMS** for content and SEO
- A **CRM** lead pipeline with staff assignment
- **WhatsApp Business API** follow-ups (automated drip sequences)

All of it runs on a shared backend and a single relational database. Public marketing content and internal sales operations therefore stay in sync.

## 2. Scope

### 2.1 In scope

| Area | Deliverables |
|---|---|
| Public website | Landing, About Us, Contact (enquiry form and WhatsApp button), Blog, Travel Packages showcase |
| CMS admin | Manage pages, banners, blog posts, packages and SEO metadata, with live publishing |
| Technical SEO and analytics | SEO URLs, dynamic titles and descriptions, `sitemap.xml`, `robots.txt`, JSON-LD, Open Graph, canonical tags, GA4, Search Console, conversion tracking |
| CRM | Lead dashboard, web-form auto-capture, manual entry, 6-stage pipeline, assignment, notes, activity history, reminders, search and filters |
| WhatsApp integration | Meta-approved template dispatch, outbound follow-ups, message logs, delivery status tracking |
| Drip sequences | Multi-step sequences, trigger engine, auto-stop on conversion or opt-out, step tracking |
| Admin and staff | Admin panel, staff accounts, role-based data isolation |
| Quality and delivery | Baseline security, input validation, workflow testing, production deployment, setup and handover |

### 2.2 Out of scope

- Online booking engine (flight, hotel or dynamic package search and APIs)
- Payment gateway, customer login portals, mobile apps
- ERP accounting, advanced BI, AI chatbots, multi-branch management
- Third-party fees: domain, hosting, Meta WhatsApp messaging, BSP fees
- Ongoing services: content writing, graphic design, SEO retainers, ad campaigns, SLA maintenance

## 3. Architecture

A single backend and relational database serve three front-end interfaces.

```mermaid
flowchart TD
    V[Public Visitor] --> W[Public Website]
    A[Admin] --> C[CMS Admin Dashboard]
    A --> R[CRM and WhatsApp Dashboard]
    S[Staff] --> R
    W --> B[(Unified Backend and Relational DB)]
    C --> B
    R --> B
    B --> M[Meta WhatsApp Business API]
    W --> G[GA4 / Search Console]
```

### 3.1 User roles

| Role | Auth | Can do | Restrictions |
|---|---|---|---|
| Public Visitor | None | Browse public pages, submit enquiries, click WhatsApp link | Read-only; no CMS, CRM or data endpoints |
| Staff | Email and password | Use CRM; view and update only **assigned** leads; change status, add notes, send WhatsApp | No unassigned leads, CMS editing, user management or drip setup |
| Admin | Email and password | Full access; edit CMS; view, search and assign all leads; manage users; configure drips | None |

## 4. Functional Modules

| ID | Module | Key requirements |
|---|---|---|
| FR01 | Public website | Responsive layout; CMS-driven hero and package grid; contact form (name, phone, email, destination, dates, details); filterable packages with day-wise itinerary; blog with categories |
| FR02 | CMS | Edit pages and banners; blog and package CRUD; draft/published states; SEO fields; instant publish |
| FR03 | SEO and analytics | Clean slugs; sitemap and robots; JSON-LD; Open Graph; required image alt text; GA4 events `form_submission` and `whatsapp_click` |
| FR04 | CRM | Dashboard counts; auto and manual lead capture; 6 stages (New, Contacted, Follow-up, Interested, Converted, Lost); assignment; notes; append-only audit log; filters; follow-up reminders |
| FR05 | WhatsApp API | Cloud API connection; manual template sends; template-only policy enforcement; message history; delivery webhooks (sent, delivered, read, failed) |
| FR06 | Drip sequences | Create, edit, enable and disable sequences; per-step delay and template; auto-enrol web leads; auto-stop rules; per-lead progress view |
| FR07 | Admin and staff | Create, update, reset and deactivate staff; backend-enforced `assigned_to_user_id` isolation |

### 4.1 Baseline drip sequence

| Step | Timing | Message | Stops when |
|---|---|---|---|
| 01 | Immediately on submission | Enquiry acknowledgement | Submission fails or phone number is invalid |
| 02 | +24 hours | First follow-up (itineraries and packages) | Converted, Lost or manually paused |
| 03 | +72 hours | Second follow-up (discounts, call-back) | Converted, Lost or opt-out |

Wording and delays are finalised in Phase 1.

## 5. Data Model

| Entity | Purpose |
|---|---|
| User | Admin or Staff accounts (role, status) |
| PageContent | Landing, About and Contact content and SEO |
| BlogPost | Articles with SEO and draft/published status |
| TravelPackage | Pricing, itinerary, gallery, featured flag, SEO |
| Lead | Customer enquiry, status, assignee, next follow-up, opt-out flag |
| LeadActivity | Notes, status changes, assignments |
| WhatsAppMessage | Template, payload, external ID, delivery status |
| DripSequence / DripStep | Sequence definition, step order, delay, template |
| SequenceEnrollment | Per-lead progress, next run time, status, stop reason |

## 6. Non-Functional Requirements

- **Security:** bcrypt/Argon2 password hashing, role checks on every endpoint, input sanitisation (SQL injection, XSS), HTTPS/TLS everywhere.
- **Performance and usability:** fast on 3G/4G; responsive on mobile, tablet and desktop; friendly error messages.
- **Reliability:** retry and logging for WhatsApp API calls; idempotent drip scheduler (no duplicate sends).
- **Maintainability:** one schema and backend for website, CMS and CRM.
- **Compliance:** approved templates only; honour customer opt-outs.

## 7. Delivery Plan (recommended 6-week baseline)

The timeline is recommended, not binding. It is to be agreed at kickoff.

| Phase | Week | Focus | Exit gate |
|---|---|---|---|
| 1. Discovery and design | 1 | Requirement freeze, wireframes, template drafts, Meta and GA4 access | Client approves SRS and designs |
| 2. Website, CMS and SEO | 2–3 | Frontend, CMS, SEO and GA4 hooks | CMS content renders on staging |
| 3. CRM and access control | 3–4 | Schema, form capture, pipeline, RBAC | Form capture and staff isolation verified |
| 4. WhatsApp and automation | 5 | API integration, logging, callbacks, drip engine | Message dispatch and auto-stop verified |
| 5. QA, UAT and handover | 6 | End-to-end QA, security checks, UAT, deployment | Client UAT and formal sign-off |

## 8. Budget and Payments

| Module | Cost (₹) | Share |
|---|---|---|
| Website UI/UX and development | 10,000 | 25.0% |
| Custom CMS admin | 6,000 | 15.0% |
| Technical SEO | 3,000 | 7.5% |
| CRM and lead management | 8,000 | 20.0% |
| WhatsApp Business API integration | 5,000 | 12.5% |
| Automated drip sequences | 5,000 | 12.5% |
| Testing, QA and deployment | 3,000 | 7.5% |
| **Total** | **40,000** | **100%** |

| Milestone | Share | Amount (₹) | Trigger |
|---|---|---|---|
| 1. Kickoff | 40% | 16,000 | Agreement and SRS sign-off |
| 2. Staging delivery | 30% | 12,000 | Website, CMS and CRM verified (end of week 4) |
| 3. Go-live and handover | 30% | 12,000 | WhatsApp testing, UAT sign-off and deployment |

**Client-borne ongoing costs:** hosting, domain and SSL; Meta and BSP messaging fees; content and media creation; marketing services; post-warranty changes.

## 9. Responsibilities

| Client | Vendor (Hustlify) |
|---|---|
| Brand assets, company text, initial packages and blog copy | Architecture, design and development of website, CMS, CRM and database |
| Access to domain, hosting, GA4 and Search Console | Technical SEO and GA4 and Search Console configuration |
| Meta Business Manager, WhatsApp onboarding and per-message fees | WhatsApp API integration and drip engine |
| Timely sign-off on mockups, copy and templates | Internal QA, security validation and workflow testing |
| User acceptance testing and final sign-off | Production deployment, admin setup, documentation and handover |

## 10. Acceptance Criteria (UAT)

1. **Enquiry to CRM and drip:** a form submission creates a `New` lead, fires GA4 `form_submission` and sends drip Step 01.
2. **CMS update:** publishing a package edit updates the public page immediately, including SEO tags and alt text.
3. **Role isolation:** Staff see only assigned leads, and direct URLs to other leads or CMS routes are blocked.
4. **Drip termination:** setting a lead to Converted or opt-out cancels pending steps and marks the sequence `Stopped`.
5. **WhatsApp CTA:** clicking the CTA opens a chat with the agency number and fires `whatsapp_click`.

## 11. Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Meta verification or template rejection | High | Medium | Start verification and templates in week 1 |
| Delayed client content | Medium | High | Content intake templates; CMS allows post-launch edits |
| Scope creep | High | Medium | Freeze the SRS; formal change-request process |
| Commercial and ownership ambiguity | High | High | Decide GST, IP, stack and warranty before kickoff |

## 12. Open Decisions (before kickoff)

| Item | Recommendation in SRS |
|---|---|
| GST on ₹40,000 | Clarify before Milestone 1 invoice |
| Tech stack | Node.js or Python, React or Vue, PostgreSQL or MySQL on cloud |
| Source code and IP ownership | Transfer to client after Milestone 3 payment |
| Post-launch warranty | 30 days from handover |
| WhatsApp provider | Direct Meta Cloud API; two-way inbox later |
| Design revisions and initial data | 2 revision rounds; up to 10 packages and 5 blog posts |
| Export and backup | CSV lead export and manual backup scripts |

## 13. Gaps to Raise with the Client

- No defined handling of inbound WhatsApp replies or opt-out capture.
- No data-privacy and consent coverage (for example India's DPDP Act) on the enquiry form.
- No backup or restore policy beyond manual scripts, and no monitoring.
- Performance targets are not measurable.
- "Instant publish" needs a stated caching strategy.
- ₹40,000 for 6 weeks is tight for this scope, so change control matters.
