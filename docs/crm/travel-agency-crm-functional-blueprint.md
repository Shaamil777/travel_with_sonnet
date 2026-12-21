# Travel Agency CRM --- Functional Blueprint

**Source:** *Travel Agency Website + CRM --- Project Plan & Software
Requirements Specification (SRS)*\
**Source version:** Version 1.0 --- Draft for Client--Vendor Review\
**Source date:** 29 November 2026\
**Purpose:** Consolidated functional blueprint of the CRM and its
connected platform modules.

> This blueprint reorganizes the requirements stated in the source SRS.
> It does not silently add unapproved functionality. Items identified as
> gaps or recommendations are explicitly marked as such.

------------------------------------------------------------------------

## 1. Product Overview

The platform is a unified digital system for a travel agency. It
combines:

1.  A public travel website.
2.  A custom CMS administration dashboard.
3.  A CRM and WhatsApp operations dashboard.

A shared application backend and relational database serve these
interfaces. The CRM manages enquiries from capture through staff
assignment, communication, follow-up and final conversion or loss.

### 1.1 Core objective

Create a centralized system that allows the agency to:

-   Capture enquiries from the website and offline channels.
-   Maintain customer enquiry records.
-   Track leads through a defined sales pipeline.
-   Assign leads to sales staff.
-   Record notes and operational activity.
-   Schedule and monitor follow-ups.
-   Send WhatsApp template messages.
-   Automate multi-step WhatsApp follow-up sequences.
-   Stop automation when a lead is converted, lost or opts out.

### 1.2 Core operating workflow

``` text
Website / Offline Enquiry
          |
          v
     Lead Created
          |
          v
   Lead Assigned to Staff
          |
          v
    Customer Contacted
          |
          v
    Follow-up / Interest
          |
          +--------------------+
          |                    |
          v                    v
       Converted              Lost
          |                    |
          +---------+----------+
                    |
                    v
       Stop Pending Automation
```

------------------------------------------------------------------------

## 2. Platform Architecture

### 2.1 Primary interfaces

  -----------------------------------------------------------------------
  Interface                           Primary responsibility
  ----------------------------------- -----------------------------------
  Public Travel Website               Visitor browsing, package discovery
                                      and enquiry capture

  Custom CMS Admin Dashboard          Manage website pages, banners,
                                      blogs, packages and SEO metadata

  CRM & WhatsApp Operations Dashboard Manage leads, pipeline,
                                      assignments, notes, reminders and
                                      WhatsApp follow-ups
  -----------------------------------------------------------------------

### 2.2 Shared architecture

-   One core application backend.
-   One unified relational database.
-   Shared data between the website, CMS and CRM.
-   Website enquiry forms create CRM lead records.
-   CRM communication and automation use the WhatsApp Business Platform
    API.
-   Website analytics use Google Analytics 4 (GA4).
-   Search monitoring and indexing use Google Search Console.

### 2.3 External integrations

  -----------------------------------------------------------------------
  Integration                         Purpose
  ----------------------------------- -----------------------------------
  Meta WhatsApp Business Platform API Outbound WhatsApp template
  or designated BSP                   messaging and delivery callbacks

  Google Analytics 4                  Website and conversion-event
                                      tracking

  Google Search Console               Search indexing and monitoring
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 3. CRM Module Map

The CRM functional scope is organized into the following modules.

  -----------------------------------------------------------------------
  ID                      Module                  Main responsibility
  ----------------------- ----------------------- -----------------------
  CRM-01                  CRM Dashboard           Summarize lead volume
                                                  and pipeline status

  CRM-02                  Lead Management         Capture, store, view
                                                  and update enquiries

  CRM-03                  Sales Pipeline          Track lead lifecycle
                                                  through six stages

  CRM-04                  Staff & Assignment      Manage staff access and
                          Management              lead ownership

  CRM-05                  Follow-up & Reminders   Schedule and identify
                                                  pending or overdue
                                                  follow-ups

  CRM-06                  WhatsApp Messaging      Send approved templates
                                                  and record message
                                                  status

  CRM-07                  Automated Drip          Configure and execute
                          Sequences               multi-step follow-up
                                                  automation

  CRM-08                  Activity & Audit        Maintain timestamped
                          History                 notes and operational
                                                  events

  INT-01                  Website & CMS           Connect public content
                          Integration             and enquiry capture to
                                                  CRM

  ANA-01                  Analytics & Tracking    Track form submissions
                                                  and WhatsApp CTA clicks
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 4. Functional Module Specifications

## CRM-01 --- CRM Dashboard

### Purpose

Provide an operational overview of incoming enquiries and the current
sales pipeline.

### Features

-   Display total lead volume.
-   Display new incoming leads.
-   Display lead counts grouped by status.
-   Provide a summary of the sales pipeline for logged-in users.

### Dashboard metrics in the SRS

  Metric        Meaning
  ------------- -------------------------------
  Total Leads   Total lead records
  New           Leads in the New stage
  Contacted     Leads in the Contacted stage
  Follow-up     Leads in the Follow-up stage
  Interested    Leads in the Interested stage
  Converted     Leads in the Converted stage
  Lost          Leads in the Lost stage

### Access

-   Admin: dashboard access across all leads.
-   Staff: CRM access limited to leads assigned to that staff account.

### Scope note

Revenue forecasting, advanced BI analytics and detailed
sales-performance analytics are not defined in the baseline SRS.

------------------------------------------------------------------------

## CRM-02 --- Lead Management

### Purpose

Maintain a centralized record for every customer enquiry.

### Lead acquisition channels

**Automatic capture** - Public website contact form. - Travel package
enquiry form. - Automatic lead creation after successful form
submission.

**Manual capture** - Phone enquiries. - Walk-in enquiries. - Other
offline enquiries entered by an authorized CRM user.

### Lead record fields

  Field                 Description
  --------------------- ---------------------------------------
  Lead ID               Unique lead identifier
  Customer Name         Customer name
  Phone Number          Customer contact number
  Email Address         Customer email
  Destination           Target travel destination
  Travel Requirements   Customer's travel requirements
  Group Size            Group size, where supplied
  Enquiry Details       Customer's enquiry message
  Source Channel        Web or Manual
  Status                Current pipeline stage
  Assigned Staff ID     Staff member responsible for the lead
  Next Follow-up Date   Scheduled next follow-up
  WhatsApp Opt-out      Customer opt-out flag
  Created At            Lead creation timestamp

### Lead operations

-   Create a lead through website capture.
-   Create a lead through manual entry.
-   View lead details.
-   Update lead information.
-   Assign or reassign a lead (Admin).
-   Update lead status (authorized user).
-   Add timestamped internal notes.
-   Search and filter lead records.
-   View lead activity history.

### Lead source values in the SRS

-   Web
-   Manual

More detailed campaign attribution is not defined in the source
requirements.

------------------------------------------------------------------------

## CRM-03 --- Sales Pipeline Management

### Purpose

Track each enquiry through a consistent six-stage sales lifecycle.

### Defined pipeline stages

    Order Stage        Meaning
  ------- ------------ ---------------------------------
        1 New          Enquiry received and recorded
        2 Contacted    Customer has been contacted
        3 Follow-up    Further contact is required
        4 Interested   Customer has expressed interest
        5 Converted    Enquiry has converted
        6 Lost         Enquiry did not convert

### Features

-   Update lead status.
-   Display leads by stage.
-   Filter leads by stage.
-   Aggregate lead counts by stage on the dashboard.
-   Record a timestamp whenever a status transition occurs.
-   Maintain status-change history in the lead activity log.

### Automation relationship

When a lead becomes **Converted** or **Lost**, its active WhatsApp drip
sequence must be stopped and pending messages must not continue.

------------------------------------------------------------------------

## CRM-04 --- Staff & Assignment Management

### Purpose

Control CRM users and ensure that each staff member can access only the
leads assigned to them.

### Admin features

-   Create staff accounts.
-   Update staff accounts.
-   Reset staff passwords.
-   Activate or deactivate staff accounts.
-   Assign leads to staff.
-   Reassign leads.
-   View and manage all leads.
-   Configure drip sequences.

### Staff features

-   Sign in to the CRM.
-   View assigned leads.
-   Update assigned lead status.
-   Add internal notes.
-   Send WhatsApp messages to assigned leads.

### Role and permission matrix

  Capability                      Public Visitor            Staff            Admin
  ----------------------------- ---------------- ---------------- ----------------
  View public website                        Yes              Yes              Yes
  Submit website enquiry                     Yes   Not applicable   Not applicable
  Access CRM                                  No              Yes              Yes
  View all leads                              No               No              Yes
  View assigned leads                         No              Yes              Yes
  Update assigned lead status                 No              Yes              Yes
  Add lead notes                              No              Yes              Yes
  Send WhatsApp messages                      No              Yes              Yes
  Assign/reassign leads                       No               No              Yes
  Manage staff accounts                       No               No              Yes
  Configure drip sequences                    No               No              Yes
  Manage CMS content                          No               No              Yes

### Mandatory authorization rule

Staff access must be restricted at the backend and API level:

``` text
Staff can access a lead only when:

lead.assigned_to_user_id == authenticated_user.id
```

Direct access to another staff member's lead URL or API resource must be
blocked.

------------------------------------------------------------------------

## CRM-05 --- Follow-up & Reminder Management

### Purpose

Help staff identify and manage enquiries that require additional
communication.

### Features

-   Set a next follow-up date on a lead.
-   Display pending follow-ups.
-   Display overdue follow-ups.
-   Filter leads by date range.
-   Show follow-up indicators in CRM views.
-   Retain follow-up-related activity in the lead record.

### Defined scope

The SRS specifies follow-up dates and overdue/pending indicators.

The following are not explicitly specified: - Email reminder delivery. -
Push notifications. - Calendar synchronization. - Recurring reminder
rules.

------------------------------------------------------------------------

## CRM-06 --- WhatsApp Business Messaging

### Purpose

Allow authorized CRM users to send WhatsApp messages to leads and retain
message records against the relevant lead.

### Connection

-   Official Meta WhatsApp Business Cloud API or designated BSP API.
-   Secure API credentials and access tokens.
-   Webhook processing for delivery reports.

### Messaging features

-   Send outbound WhatsApp messages from the lead detail panel.
-   Use approved WhatsApp template formats where required.
-   Record message payload.
-   Record template name.
-   Record dispatch timestamp.
-   Associate messages with the relevant lead.
-   Receive and process delivery-status callbacks.

### Message delivery statuses

  Status      Meaning
  ----------- -------------------------
  Sent        Message accepted/sent
  Delivered   Message delivered
  Read        Message read
  Failed      Message delivery failed

### Policy requirements

-   Use Meta-approved templates where required, including outside the
    24-hour customer-service window.
-   Respect customer opt-out preferences.
-   Log failed API calls and apply retry logic as specified in the
    non-functional requirements.

### Scope boundary

The SRS confirms outbound template messaging and centralized message
logs. A complete two-way WhatsApp conversation inbox is not confirmed in
the baseline scope.

------------------------------------------------------------------------

## CRM-07 --- Automated WhatsApp Drip Sequences

### Purpose

Automatically send scheduled follow-up messages to newly captured leads.

### Admin sequence management

-   Create a sequence.
-   Edit a sequence.
-   Enable or disable a sequence.
-   Configure multiple sequential steps.
-   Set delay intervals.
-   Select approved WhatsApp templates for each step.
-   Monitor execution and enrollment status.

### Sequence configuration fields

  Field           Purpose
  --------------- ----------------------------------
  Sequence Name   Identifies the automation
  Trigger Event   Event that starts enrollment
  Active Status   Enables or disables the sequence
  Step Order      Position of a step
  Delay Hours     Delay before execution
  Template Name   Approved message template

### Baseline example sequence

  -----------------------------------------------------------------------
  Step                    Schedule                Message purpose
  ----------------------- ----------------------- -----------------------
  Step 01                 Immediately after       Acknowledge receipt and
                          successful web enquiry  confirm agent follow-up

  Step 02                 24 hours after initial  Offer assistance with
                          submission              itineraries and
                                                  packages

  Step 03                 72 hours after initial  Share package discounts
                          submission              and encourage a
                                                  callback
  -----------------------------------------------------------------------

### Automatic enrollment

Newly captured website leads are automatically enrolled in the active
primary follow-up sequence.

### Stop and pause conditions

An active sequence must be suspended or terminated when:

1.  Lead status changes to Converted.
2.  Lead status changes to Lost.
3.  Customer opts out of WhatsApp messaging.
4.  Admin flags the lead as ineligible.
5.  Admin manually removes the lead from automation.

### Sequence visibility on lead detail

Display: - Current sequence status. - Current step reached. - Upcoming
message execution time. - Complete execution history. - Stop reason,
where applicable.

### Enrollment statuses

-   Active
-   Paused
-   Completed
-   Stopped

### Reliability requirements

-   Scheduled execution must be idempotent.
-   A given step must not dispatch duplicate messages to the same lead.
-   API failures must be logged.
-   Outbound API calls must incorporate retry logic.

------------------------------------------------------------------------

## CRM-08 --- Activity & Audit History

### Purpose

Maintain a timestamped record of important events associated with a
lead.

### Activity types defined in the data model

-   Note
-   Status Change
-   Assignment

The broader SRS activity requirements also include outbound WhatsApp
dispatches.

### Activity record fields

  Field           Description
  --------------- -----------------------------------
  Activity ID     Unique activity identifier
  Lead ID         Related lead
  User ID         User who performed the activity
  Activity Type   Note, status change or assignment
  Description     Activity details
  Created At      Timestamp

### Activity history should record

-   Internal note additions.
-   Lead status changes.
-   Staff assignments and reassignments.
-   Outbound WhatsApp dispatches.

The SRS describes the activity log as append-only.

------------------------------------------------------------------------

## 5. Supporting Platform Modules

These modules connect to the CRM but are not all CRM-native functions.

## INT-01 --- Public Website & Enquiry Capture

### Website pages

-   Landing page.
-   About Us.
-   Contact.
-   Travel package listing.
-   Individual travel package detail.
-   Blog index.
-   Individual blog article.

### Enquiry form fields

-   Customer name.
-   Phone number.
-   Email address.
-   Target destination.
-   Travel requirements and dates.
-   Enquiry details.

### Package enquiry information

Travel package detail pages include: - Package pricing. - Duration. -
Day-wise itinerary. - Inclusions and exclusions. - Photo gallery. -
Embedded enquiry form.

### CRM connection

A successful website enquiry must: 1. Create a lead in the CRM. 2. Set
the lead status to New. 3. Record the source as Web. 4. Trigger the
applicable GA4 form event. 5. Enroll the lead in the active primary drip
sequence.

------------------------------------------------------------------------

## INT-02 --- Custom CMS

### Page and banner management

-   Edit landing page content.
-   Edit About Us content.
-   Edit Contact page content.
-   Manage promotional headlines.
-   Manage hero banners.

### Blog management

-   Create blog posts.
-   Read/view blog posts.
-   Update blog posts.
-   Delete blog posts.
-   Set draft or published status.
-   Set publication dates.
-   Upload feature images.
-   Assign categories.

### Travel package management

-   Create packages.
-   View packages.
-   Update packages.
-   Delete packages.
-   Configure package title.
-   Configure destination.
-   Configure base price.
-   Configure duration.
-   Enter day-wise itinerary.
-   Upload cover image.
-   Upload gallery images.
-   Set featured status.

### SEO administration

-   SEO title.
-   Meta description.
-   Canonical URL.
-   Open Graph metadata.
-   Image alt text.

### Publishing behaviour

Published CMS changes must update the public website. Draft content must
remain hidden from public view.

------------------------------------------------------------------------

## ANA-01 --- SEO & Website Analytics

### Technical SEO

-   Clean SEO-friendly URLs.
-   Dynamic page titles.
-   Dynamic meta descriptions.
-   Dynamic XML sitemap.
-   robots.txt.
-   JSON-LD structured data.
-   Open Graph tags.
-   Canonical URLs.
-   Required image alt text.
-   Optimized media formats.

### Integrations

-   Google Analytics 4.
-   Google Search Console.

### GA4 events defined in the SRS

  Event               Trigger
  ------------------- --------------------------------------------
  `form_submission`   Successful website enquiry form submission
  `whatsapp_click`    Visitor clicks a direct WhatsApp CTA

------------------------------------------------------------------------

## 6. Data Model Blueprint

The SRS defines the following principal entities.

### 6.1 User

  Attribute       Description
  --------------- ----------------------
  id              User identifier
  name            User name
  email           Login email
  password_hash   Secure password hash
  role            Admin or Staff
  status          Active or Inactive
  created_at      Creation timestamp

Relationships: - One-to-many with assigned Leads. - One-to-many with
LeadActivity records authored by the user.

### 6.2 Lead

  Attribute             Description
  --------------------- -------------------------
  id                    Lead identifier
  customer_name         Customer name
  phone                 Phone number
  email                 Email address
  destination           Target destination
  travel_requirements   Travel requirements
  enquiry_details       Enquiry message
  source                Web or Manual
  status                Current pipeline status
  assigned_to_user_id   Assigned staff member
  next_followup_date    Next follow-up date
  whatsapp_opt_out      Opt-out flag
  created_at            Creation timestamp

Relationships: - Belongs to User (assigned staff). - One-to-many with
LeadActivity. - One-to-many with WhatsAppMessage. - One-to-many with
SequenceEnrollment.

### 6.3 LeadActivity

  Attribute       Description
  --------------- -----------------------------------
  id              Activity identifier
  lead_id         Related lead
  user_id         User who performed the activity
  activity_type   Note, Status Change or Assignment
  description     Activity details
  created_at      Timestamp

### 6.4 WhatsAppMessage

  Attribute             Description
  --------------------- ---------------------------------
  id                    Message identifier
  lead_id               Related lead
  template_name         Template used
  message_payload       Message content/payload
  external_message_id   Provider message identifier
  delivery_status       Sent, Delivered, Read or Failed
  sent_at               Dispatch timestamp

### 6.5 DripSequence

  Attribute       Description
  --------------- ---------------------
  id              Sequence identifier
  sequence_name   Sequence name
  trigger_event   Enrollment trigger
  is_active       Active state
  created_at      Creation timestamp

Relationships: - One-to-many with DripStep. - One-to-many with
SequenceEnrollment.

### 6.6 DripStep

  Attribute       Description
  --------------- -------------------
  id              Step identifier
  sequence_id     Parent sequence
  step_order      Step position
  delay_hours     Execution delay
  template_name   WhatsApp template

### 6.7 SequenceEnrollment

  Attribute            Description
  -------------------- --------------------------------------
  id                   Enrollment identifier
  lead_id              Enrolled lead
  sequence_id          Related sequence
  current_step_order   Current step
  next_run_at          Next scheduled execution
  enrollment_status    Active, Paused, Completed or Stopped
  stop_reason          Reason for stopping

### 6.8 CMS entities

  Entity          Main responsibility
  --------------- --------------------------------------------
  PageContent     Website page content and page SEO
  BlogPost        Blog content, categories and publishing
  TravelPackage   Package details, itinerary, images and SEO

------------------------------------------------------------------------

## 7. Security & Non-Functional Requirements

### 7.1 Security

-   Hash user passwords using a secure algorithm such as bcrypt or
    Argon2.
-   Validate authenticated sessions.
-   Enforce role-based authorization on every administrative and API
    endpoint.
-   Restrict staff data access to assigned leads.
-   Validate and sanitize form submissions and API inputs.
-   Protect against SQL injection and cross-site scripting.
-   Use TLS/HTTPS for web traffic.

### 7.2 Performance & usability

-   Optimize public pages for standard 3G/4G mobile networks.
-   Maintain responsive layouts across mobile, tablet and desktop.
-   Provide user-friendly validation and network error messages.

### 7.3 Integration reliability

-   Implement WhatsApp API retry logic.
-   Log API failures.
-   Make scheduled drip execution idempotent.
-   Prevent duplicate message dispatches for the same lead and sequence
    step.

### 7.4 Maintainability

-   Use one unified backend and database schema for the website, CMS and
    CRM.
-   Avoid duplicated records and synchronization inconsistencies.

### 7.5 Messaging compliance

-   Follow Meta WhatsApp Business Platform policies.
-   Use approved templates where required.
-   Honor customer opt-out preferences.

------------------------------------------------------------------------

## 8. User Acceptance Test Scenarios

The following scenarios are explicitly defined in the SRS.

  -----------------------------------------------------------------------
  Test                    Setup                   Expected result
  ----------------------- ----------------------- -----------------------
  Public enquiry to CRM   Visitor submits website Lead is created with
  and drip                form                    New status, GA4 event
                                                  fires and Step 01 is
                                                  dispatched

  Dynamic CMS update and  Admin edits package     Public package page
  SEO                     content and publishes   reflects updated
                                                  content and SEO
                                                  metadata

  Staff data isolation    Staff logs into CRM     Staff sees only
                                                  assigned leads;
                                                  unauthorized lead and
                                                  CMS access is blocked

  Drip termination        Active lead becomes     Pending messages are
                          Converted or opts out   cancelled and
                                                  enrollment is Stopped

  WhatsApp CTA tracking   Visitor clicks website  Direct WhatsApp chat
                          WhatsApp CTA            opens and GA4 event
                                                  fires
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 9. Scope Boundaries

### Included in the baseline

-   Public travel website.
-   Custom CMS.
-   Website enquiry capture.
-   CRM dashboard.
-   Lead management.
-   Six-stage sales pipeline.
-   Manual lead entry.
-   Staff accounts and role-based access.
-   Lead assignment.
-   Internal notes and activity history.
-   Follow-up dates and indicators.
-   Outbound WhatsApp template messaging.
-   WhatsApp delivery status tracking.
-   Automated multi-step drip sequences.
-   Sequence auto-stop rules.
-   Technical SEO.
-   GA4 and Search Console integration.
-   Baseline testing and production deployment.

### Explicitly excluded

-   Direct flight booking engine.
-   Hotel booking engine.
-   Dynamic package booking engine.
-   Payment gateway integration.
-   Customer self-service portal.
-   Mobile applications.
-   Full ERP accounting.
-   Advanced BI analytics.
-   AI conversational chatbot.
-   Multi-branch management.
-   Ongoing digital marketing services.
-   Ongoing content creation.
-   Third-party service and messaging fees.

### Not confirmed or requiring clarification

-   Full two-way WhatsApp inbox.
-   Advanced calendar integration.
-   Email or push reminder notifications.
-   Automatic round-robin lead assignment.
-   Duplicate lead detection.
-   Campaign-level lead attribution.
-   Advanced conversion and revenue reports.

These items must not be treated as committed baseline features without
approval.

------------------------------------------------------------------------

## 10. Open Decisions Before Development

The source SRS lists the following items for mutual confirmation.

  -----------------------------------------------------------------------
  Decision                Required clarification  Baseline recommendation
                                                  in SRS
  ----------------------- ----------------------- -----------------------
  GST                     Whether ₹40,000         Confirm before billing
                          includes GST            

  Technology stack        Framework, language and Modern web stack with
                          database                relational database

  Source code and IP      Ownership and           Transfer after final
                          repository transfer     settlement

  Warranty                Post-handover bug-fix   30 days
                          period                  

  WhatsApp provider       Direct Meta API or BSP  Direct Meta Cloud API

  Two-way WhatsApp        Whether inbox           Potential future
                          conversations are       upgrade
                          managed in CRM          

  Design revisions        Number of UI/UX         Two rounds
                          revisions               

  Initial content upload  Number of packages and  Up to 10 packages and 5
                          blogs                   blog posts

  Data export             CSV export availability Basic CSV lead export
                                                  recommended

  Backups                 Backup utilities        Manual database backup
                                                  scripts recommended
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 11. Suggested Development Sequence

The source project plan recommends a six-week baseline schedule. The
following sequence preserves that schedule.

  -----------------------------------------------------------------------
  Phase                   Timeline                Main deliverables
  ----------------------- ----------------------- -----------------------
  1\. Discovery & Design  Week 1                  Signed SRS, wireframes,
                                                  approved message
                                                  templates and
                                                  architecture

  2\. Website, CMS & SEO  Weeks 2--3              Public website, CMS and
                                                  SEO implementation

  3\. CRM & Access        Weeks 3--4              Lead database, capture,
  Control                                         pipeline, assignment,
                                                  notes, reminders and
                                                  RBAC

  4\. WhatsApp &          Week 5                  API connection,
  Automation                                      template messaging,
                                                  callbacks and drip
                                                  sequences

  5\. QA, UAT & Handover  Week 6                  Testing, deployment,
                                                  credentials and
                                                  documentation
  -----------------------------------------------------------------------

The source describes this as a recommended baseline subject to mutual
agreement, not a binding delivery commitment.

------------------------------------------------------------------------

## 12. Product Assessment & Future Extension Opportunities

This section separates potential product improvements from the approved
SRS baseline.

The baseline is strongest in: - Centralized enquiry capture. - Defined
sales pipeline. - Staff-based lead ownership. - WhatsApp follow-up
automation. - Timestamped activity history. - Unified website, CMS and
CRM data.

Potential future extensions to evaluate:

  -----------------------------------------------------------------------
  Area                    Possible extension      Status
  ----------------------- ----------------------- -----------------------
  Lead quality            Duplicate detection and Not in baseline
                          lead validation         

  Lead distribution       Round-robin or          Not in baseline
                          rule-based assignment   

  Customer history        Full two-way WhatsApp   Future possibility
                          inbox                   

  Reminders               Email, push or calendar Not specified
                          reminders               

  Sales reporting         Conversion rates and    Not in baseline
                          staff performance       

  Attribution             Campaign and referral   Not in baseline
                          source tracking         

  Customer management     Customer profiles       Not specified
                          beyond individual       
                          enquiries               

  Booking operations      Booking and reservation Excluded from current
                          management              scope

  Finance                 Payments and accounting Excluded from current
                                                  scope
  -----------------------------------------------------------------------

### Reusable product architecture consideration

If the platform is intended to become a reusable CRM product for
multiple businesses, consider separating:

-   **Core CRM engine:** users, leads, pipeline, activities,
    assignments, reminders and automation.
-   **Travel-specific layer:** destinations, travel dates, group size,
    packages and itinerary enquiries.
-   **Integration layer:** WhatsApp, website forms and analytics.

This is an architectural recommendation for a possible future product
direction, not a requirement in the current SRS.

------------------------------------------------------------------------

## 13. Final Functional Inventory

  Category              Capability
  --------------------- --------------------------------------------------------
  Dashboard             Lead and pipeline overview
  Lead capture          Website and manual lead creation
  Lead records          Customer and enquiry information
  Pipeline              Six defined sales stages
  Assignment            Admin assignment and reassignment
  Access control        Admin and staff role restrictions
  Follow-up             Next follow-up date and overdue indicators
  Messaging             Outbound WhatsApp template messages
  Message tracking      Sent, Delivered, Read and Failed
  Automation            Multi-step WhatsApp drip sequences
  Automation controls   Enrollment, scheduling, pause and termination
  Activity              Notes, status changes, assignments and message history
  CMS connection        Website pages, blogs and packages
  Analytics             Form and WhatsApp click events
  Security              Password hashing, authorization, validation and HTTPS
  Reliability           API retries, error logging and idempotent scheduling

------------------------------------------------------------------------

## 14. Source Reference

This blueprint is based on:

**Travel Agency Website + CRM --- Project Plan & Software Requirements
Specification (SRS)**

-   Version: 1.0 (Draft for Client--Vendor Review)
-   Date: 29 November 2026
-   Length: 18 pages

The module requirements, roles, data entities, non-functional
requirements, UAT scenarios and open decisions are reorganized from the
source document. No external research has been used.
