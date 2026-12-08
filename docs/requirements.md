# Requirements Specification

**Project:** Travel Agency Website, CMS, CRM & WhatsApp Automation Platform  
**Version:** 1.0  
**Date:** December 2024

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [User Roles & Permissions](#2-user-roles--permissions)
3. [Functional Requirements](#3-functional-requirements)
4. [Data Requirements](#4-data-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Technical Requirements](#6-technical-requirements)
7. [Integration Requirements](#7-integration-requirements)

---

## 1. System Overview

### 1.1 Platform Architecture

A unified digital platform consisting of:
- **Public Website** - Customer-facing marketing site
- **CMS (Content Management System)** - Admin interface for content management
- **CRM (Customer Relationship Management)** - Lead and sales pipeline management
- **WhatsApp Automation** - Automated follow-up sequences via WhatsApp Business API

**Key Principle:** Single backend, single database, synchronized data across all modules.

---

## 2. User Roles & Permissions

### 2.1 Public Visitor
- **Authentication:** None required
- **Access:**
  - Browse all public pages
  - Submit enquiry forms
  - Click WhatsApp contact button
- **Restrictions:**
  - Cannot access admin/CRM interfaces
  - No data modification capabilities

### 2.2 Staff User
- **Authentication:** Email and password
- **Access:**
  - CRM dashboard (assigned leads only)
  - View and update assigned leads
  - Change lead status
  - Add notes and activities
  - Send WhatsApp messages to assigned leads
  - View message history for assigned leads
- **Restrictions:**
  - Cannot access unassigned leads
  - Cannot access CMS
  - Cannot manage users
  - Cannot configure drip sequences
  - Direct URL access to unauthorized resources blocked

### 2.3 Admin User
- **Authentication:** Email and password
- **Access:**
  - Full CMS access (all content management)
  - Full CRM access (all leads)
  - User management (create, edit, deactivate staff)
  - Drip sequence configuration
  - System-wide search and reporting
  - Lead assignment and reassignment
- **Restrictions:** None

---

## 3. Functional Requirements

### 3.1 Public Website (FR01)

#### 3.1.1 Homepage
- **Hero Section**
  - CMS-managed hero banner with image, headline, and CTA
  - Multiple banner support with rotation capability
  - Responsive images for different screen sizes

- **Featured Packages Section**
  - Display packages marked as "featured" in CMS
  - Grid layout (responsive: 1 col mobile, 2 cols tablet, 3 cols desktop)
  - Each card shows: thumbnail, title, duration, starting price, CTA button

- **About Section**
  - CMS-editable content
  - Company highlights and unique selling points

- **Contact CTA Section**
  - Enquiry form preview or CTA
  - WhatsApp quick contact button

#### 3.1.2 Travel Packages Page
- **Package Listing**
  - Display all published packages
  - Filter by: destination, duration, price range, category
  - Sort by: price (low to high, high to low), duration, latest
  - Grid and list view options

- **Package Detail Page**
  - Full package information: title, description, images gallery
  - Day-wise itinerary breakdown
  - Inclusions and exclusions
  - Pricing details
  - Booking enquiry form (pre-filled with package details)
  - WhatsApp enquiry button with package reference
  - Related packages suggestion
  - SEO metadata (title, description, keywords)

#### 3.1.3 Blog
- **Blog Listing Page**
  - Display all published blog posts
  - Filter by category
  - Search by title/content
  - Pagination (10 posts per page)
  - Each post shows: featured image, title, excerpt, publish date, category, read more link

- **Blog Post Detail**
  - Full article content with rich text formatting
  - Featured image
  - Author information
  - Publish date and category tags
  - Related posts section
  - Social sharing buttons
  - SEO metadata

#### 3.1.4 About Us Page
- CMS-editable company information
- Mission, vision, values
- Team section (optional)
- Awards/certifications

#### 3.1.5 Contact Page
- **Contact Information**
  - Office address
  - Phone numbers (clickable on mobile)
  - Email address
  - Office hours
  - Google Maps embed

- **Enquiry Form** (details in FR01.6)

- **WhatsApp Contact Button**
  - Opens WhatsApp with pre-filled message
  - Agency phone number auto-populated
  - Fires GA4 `whatsapp_click` event

#### 3.1.6 Enquiry Form
**Form Fields:**
- Name (required, text, 2-100 characters)
- Phone Number (required, format validation, 10 digits)
- Email (required, email format validation)
- Preferred Destination (required, dropdown or text)
- Travel Dates (optional, date range picker)
- Number of Travelers (optional, number)
- Additional Details (optional, textarea, max 500 characters)
- Consent checkbox (required, "I agree to be contacted regarding my enquiry")

**Form Behavior:**
- Client-side validation with error messages
- Server-side validation and sanitization
- On successful submission:
  - Create lead in CRM with status "New"
  - Send confirmation message to customer via WhatsApp (Drip Step 01)
  - Fire GA4 `form_submission` event
  - Display success message: "Thank you! We'll contact you shortly."
  - Clear form fields

**Error Handling:**
- Display field-specific errors inline
- Generic submission error: "Something went wrong. Please try again or contact us via WhatsApp."

---

### 3.2 Content Management System (FR02)

#### 3.2.1 CMS Dashboard
- Welcome message with admin name
- Quick stats: published pages, packages, blog posts
- Recent activity log
- Quick actions: add package, add blog post

#### 3.2.2 Page Management
**Manageable Pages:**
- Homepage (hero banners, featured packages section)
- About Us
- Contact (contact info only; form is system-managed)

**Page Editor:**
- Rich text editor (WYSIWYG) for content sections
- Image upload and management
- SEO section (see FR03.1)
- Save as Draft / Publish actions
- Preview before publishing
- Publish history and version tracking

#### 3.2.3 Travel Package Management
**Package List View:**
- Table with columns: thumbnail, title, duration, price, status, featured, actions
- Search by title
- Filter by: status (draft/published), category, destination
- Bulk actions: publish, unpublish, delete

**Add/Edit Package:**
- **Basic Information**
  - Title (required)
  - Slug (auto-generated from title, editable)
  - Category (dropdown: Adventure, Honeymoon, Family, Religious, etc.)
  - Destination (text)
  - Duration (number of days)
  - Starting Price (number)
  - Currency (default INR)
  
- **Description**
  - Short description (textarea, 200 characters, used in cards)
  - Full description (rich text editor)

- **Itinerary**
  - Day-wise itinerary builder
  - Each day: Day number, title, description
  - Add/remove/reorder days

- **Inclusions & Exclusions**
  - Inclusions (rich text or bullet list)
  - Exclusions (rich text or bullet list)

- **Images**
  - Featured image (required, used in cards and detail page header)
  - Gallery images (multiple upload)
  - Image alt text (required for accessibility)

- **Pricing & Options**
  - Base price
  - Price variations (optional): per person, per couple, group discount

- **SEO** (see FR03.1)

- **Settings**
  - Status: Draft / Published
  - Featured (checkbox - show on homepage)
  - Publish date (optional, for scheduling)

- **Actions**
  - Save Draft
  - Publish
  - Duplicate Package
  - Delete

#### 3.2.4 Blog Management
**Blog Post List View:**
- Table: featured image, title, category, author, publish date, status, actions
- Search by title
- Filter by: status, category, date range
- Bulk actions: publish, unpublish, delete

**Add/Edit Blog Post:**
- Title (required)
- Slug (auto-generated, editable)
- Category (dropdown or create new)
- Author (default: admin name)
- Featured Image (required)
- Featured image alt text (required)
- Excerpt (textarea, 200 characters)
- Content (rich text editor)
- Tags (comma-separated)
- SEO (see FR03.1)
- Status: Draft / Published
- Publish date (schedule publishing)
- Actions: Save Draft, Publish, Delete

#### 3.2.5 Banner Management
- Manage homepage hero banners
- Each banner:
  - Image (desktop and mobile versions)
  - Headline (optional)
  - Subheadline (optional)
  - CTA text and link (optional)
  - Display order
  - Active status
- Add, edit, delete, reorder banners

#### 3.2.6 Media Library
- Central repository for all uploaded images
- Upload multiple files
- View as grid or list
- Search by filename
- Filter by type, upload date
- Display image details: filename, size, dimensions, URL
- Delete unused media
- Replace image (update all references)

---

### 3.3 Technical SEO & Analytics (FR03)

#### 3.3.1 SEO Fields (per page/post/package)
- **Meta Title** (60 characters recommended)
- **Meta Description** (160 characters recommended)
- **Keywords** (comma-separated)
- **Canonical URL** (auto-generated, editable)
- **Open Graph Tags**
  - OG Title (defaults to meta title)
  - OG Description (defaults to meta description)
  - OG Image (defaults to featured image)
  - OG Type (article, website, product)

#### 3.3.2 Technical SEO Implementation
- **Clean URLs**
  - Format: `/packages/[slug]`, `/blog/[slug]`
  - No query parameters in public URLs
  - 301 redirects for slug changes

- **Sitemap.xml**
  - Auto-generated XML sitemap
  - Include: homepage, static pages, packages, blog posts
  - Exclude: draft content, admin/CRM pages
  - Update frequency: daily
  - Accessible at: `/sitemap.xml`

- **Robots.txt**
  - Accessible at: `/robots.txt`
  - Allow: all public pages
  - Disallow: `/admin/*`, `/crm/*`, `/api/*`
  - Sitemap reference

- **Structured Data (JSON-LD)**
  - Homepage: Organization schema
  - Packages: Product/Offer schema (name, price, description, image)
  - Blog posts: Article schema (headline, author, publish date, image)
  - Contact page: LocalBusiness schema

- **Canonical Tags**
  - Every page includes canonical link
  - Prevents duplicate content issues

- **Alt Text Enforcement**
  - CMS requires alt text for all images
  - Validation error if missing

#### 3.3.3 Google Analytics 4 (GA4)
- GA4 tracking code on all public pages
- **Custom Events:**
  - `form_submission`: fired when enquiry form submitted successfully
    - Parameters: `form_location` (page URL), `destination` (if selected)
  - `whatsapp_click`: fired when WhatsApp button clicked
    - Parameters: `button_location` (page URL)
  - `package_view`: fired when package detail page loaded
    - Parameters: `package_title`, `package_price`
  - `page_view`: automatic (default GA4 event)

#### 3.3.4 Google Search Console
- Site verification
- Sitemap submission
- Configure admin to receive Search Console alerts

---

### 3.4 CRM & Lead Management (FR04)

#### 3.4.1 CRM Dashboard

**Overview Metrics (Cards):**
- Total Leads (all time)
- New Leads (this week/month)
- Leads by Stage:
  - New
  - Contacted
  - Follow-up
  - Interested
  - Converted
  - Lost
- Conversion Rate
- Leads Assigned to Me (staff only)

**Recent Activity Feed:**
- Last 20 activities across all leads (or assigned leads for staff)
- Activity types: lead created, status changed, note added, WhatsApp sent
- Each item shows: timestamp, lead name, activity description, user who performed action

**Upcoming Follow-ups:**
- List of leads with follow-up dates in next 7 days
- Sorted by date (soonest first)
- Quick action to view lead details

#### 3.4.2 Lead List View

**Display Table Columns:**
- Lead ID (auto-increment)
- Name
- Phone
- Email
- Destination
- Status (badge with color)
- Assigned To (staff name or "Unassigned")
- Created Date
- Last Activity Date
- Next Follow-up Date
- Actions (View, Edit, Assign)

**Filters:**
- Status (multi-select)
- Assigned to (dropdown: All, Unassigned, Me, specific staff)
- Date range (created date)
- Destination (dropdown)
- Source (web form, manual entry, WhatsApp, referral)
- Search (by name, phone, email)

**Sorting:**
- By any column
- Default: Latest created first

**Pagination:**
- 20 leads per page
- Page navigation

**Bulk Actions (Admin only):**
- Assign selected leads to staff
- Export selected leads to CSV
- Delete selected leads (with confirmation)

#### 3.4.3 Lead Detail View

**Lead Information Section:**
- Name
- Phone (clickable: call or WhatsApp)
- Email (clickable: compose email)
- Preferred Destination
- Travel Dates
- Number of Travelers
- Additional Details
- Source (how lead was captured)
- Created Date
- Assigned To (editable by admin)
- Status (editable dropdown)
- Next Follow-up Date (editable date picker)
- Opt-out Status (checkbox: exclude from drip sequences)

**Activity Timeline:**
- Reverse chronological list of all activities
- Each activity shows:
  - Timestamp
  - User who performed action
  - Activity type (icon + label)
  - Details/description
- Activity types:
  - Lead created
  - Status changed (show old status → new status)
  - Note added
  - WhatsApp message sent (show template name)
  - Follow-up reminder set
  - Lead assigned/reassigned
  - Drip sequence enrolled/stopped

**Add Note:**
- Textarea (500 characters max)
- Save button
- Note appears in activity timeline immediately

**Send WhatsApp Message:**
- Select approved template from dropdown
- Preview template content
- Send button
- Logged in activity timeline
- Shows delivery status after sending

**Edit Lead:**
- Modal or inline edit mode
- Editable fields: name, phone, email, destination, dates, travelers, details
- Save changes

**Change Status:**
- Dropdown with 6 stages
- On change: prompt for optional note ("Why is status changing?")
- Triggers drip sequence stop if changed to "Converted" or "Lost"

**Set Follow-up Reminder:**
- Date picker
- Optional reminder note
- Save
- Appears in dashboard's "Upcoming Follow-ups"

#### 3.4.4 Lead Capture

**Automatic Capture (Web Form):**
- When enquiry form submitted on website
- Creates lead with:
  - Status: "New"
  - Source: "Web Form"
  - All form field data
  - Assigned To: null (unassigned)
  - Auto-enroll in baseline drip sequence

**Manual Lead Entry:**
- CRM → "Add Lead" button
- Form with same fields as web form
- Additional fields:
  - Source (dropdown: Phone Call, Walk-in, Referral, Social Media, Other)
  - Assigned To (dropdown of staff, optional)
  - Status (default: New)
  - Notes
- Save button
- Option to enroll in drip sequence (checkbox, default checked)

#### 3.4.5 Lead Assignment

**Admin Actions:**
- Assign lead to specific staff user
- Reassign lead to different staff
- Unassign lead (set to null)

**Staff Access Control:**
- Staff can only see leads assigned to them
- Attempting to access unassigned lead via direct URL: "Access Denied" or redirect to dashboard

**Assignment Log:**
- Every assignment/reassignment logged in activity timeline
- Shows: who assigned, to whom, when

#### 3.4.6 Lead Search & Filters

**Search Bar:**
- Real-time search (or search on button click)
- Search across: name, phone, email, destination

**Advanced Filters Panel:**
- Status filter (checkboxes)
- Assigned to filter (dropdown)
- Date range filter (created date, follow-up date)
- Destination filter
- Source filter
- Apply Filters / Clear Filters buttons

**Filter Persistence:**
- Selected filters remain active during session
- Display active filters as badges above table
- Click badge to remove individual filter

#### 3.4.7 Activity History & Audit Log

**Purpose:**
- Track all actions on each lead
- Append-only (no deletion or editing of logs)
- Provides transparency and accountability

**Logged Activities:**
- Lead created (by whom, when, source)
- Status changes (old → new status, by whom, when, optional note)
- Notes added (by whom, when, note text)
- WhatsApp messages sent (template name, by whom, when, delivery status)
- Lead assigned/reassigned (from whom to whom, by admin, when)
- Follow-up reminder set (date, by whom, when)
- Drip sequence enrollment (sequence name, when)
- Drip sequence stopped (reason: manual, converted, lost, opt-out, when)
- Lead edited (fields changed, by whom, when)

**Display:**
- In lead detail view, activity timeline section
- Sortable by date
- Filterable by activity type

---

### 3.5 WhatsApp Business API Integration (FR05)

#### 3.5.1 WhatsApp API Connection
- Use Meta WhatsApp Business Cloud API
- Configuration in admin settings:
  - Phone Number ID
  - Business Account ID
  - Access Token (secure storage)
  - Webhook URL for status updates
  - Webhook Verification Token

#### 3.5.2 Approved Message Templates

**Template Management:**
- Display list of approved templates fetched from Meta API
- Each template shows:
  - Name
  - Language
  - Category (marketing, utility, authentication)
  - Status (approved, pending, rejected)
  - Content preview
  - Variables/placeholders
- Cannot send messages with unapproved templates
- Refresh templates list (sync with Meta)

**Template Creation:**
- Link to Meta Business Manager (templates must be approved by Meta)
- Instructions for creating templates

#### 3.5.3 Sending WhatsApp Messages

**Manual Send (from CRM):**
- In lead detail view, "Send WhatsApp" button
- Modal opens with:
  - Select template dropdown (only approved templates)
  - Template preview with placeholders highlighted
  - Input fields for template variables (e.g., `{{customer_name}}`, `{{destination}}`)
  - Recipient phone number (pre-filled from lead)
  - Send button
- On send:
  - API call to Meta WhatsApp API
  - Log message in database with status "Sent"
  - Log activity in lead timeline
  - Close modal, show success toast

**Automated Send (Drip Sequences):**
- Triggered by drip engine (see FR06)
- Same logging and status tracking

**Rate Limiting:**
- Respect WhatsApp API rate limits
- Queue messages if rate limit reached
- Retry failed messages (up to 3 attempts)

#### 3.5.4 Message History

**In Lead Detail View:**
- Section showing all WhatsApp messages sent to this lead
- Each message displays:
  - Timestamp
  - Template name
  - Message content (rendered with actual values)
  - Delivery status (sent, delivered, read, failed)
  - Sent by (user or "Automated - Drip Sequence")
- Filter by status, date range

**Message Status Updates:**
- Webhook receives status updates from Meta API
- Delivery statuses:
  - **Sent**: message sent to WhatsApp servers
  - **Delivered**: message delivered to recipient's device
  - **Read**: recipient opened message
  - **Failed**: delivery failed (invalid number, blocked, etc.)
- Update message status in database in real-time
- Display in message history with status badge

#### 3.5.5 Delivery Status Tracking

**Status Webhook Handler:**
- Endpoint: `/api/webhooks/whatsapp-status`
- Verify webhook signature
- Parse status update payload
- Update message record in database
- If status = "Failed", log error details

**Failed Message Handling:**
- Mark message as failed
- Log failure reason
- Alert admin (optional: email or in-app notification)
- Do not retry indefinitely (max 3 retries)

#### 3.5.6 Opt-out Handling

**Opt-out Mechanism:**
- If customer replies with "STOP", "UNSUBSCRIBE", or similar (detected via webhook)
- Mark lead as opted-out in CRM
- Stop all drip sequences for this lead
- Prevent future automated messages
- Staff can still send manual messages (with warning)

**Opt-out Status:**
- Checkbox in lead detail: "Opted out of automated messages"
- Editable by admin/staff
- If checked:
  - Exclude from drip sequences
  - Display warning before manual send

---

### 3.6 Automated Drip Sequences (FR06)

#### 3.6.1 Drip Sequence Overview

**Purpose:**
- Automate follow-up messages to leads via WhatsApp
- Nurture leads through multi-step communication sequences
- Increase conversion rates with timely, relevant messages

**Core Concepts:**
- **Sequence**: A series of steps (messages) with specific timing
- **Step**: An individual message in a sequence, with delay and template
- **Enrollment**: A lead's participation in a sequence
- **Trigger**: Condition that enrolls a lead (e.g., form submission)
- **Stop Rules**: Conditions that halt a sequence (e.g., conversion, opt-out)

#### 3.6.2 Baseline Drip Sequence

**Default Sequence (Auto-created):**
- **Name:** "New Lead Follow-up"
- **Trigger:** Web form submission
- **Status:** Enabled

**Steps:**
1. **Step 01 - Acknowledgement**
   - **Timing:** Immediately on enrollment (0 hours delay)
   - **Template:** "enquiry_acknowledgement"
   - **Content:** "Hi {{customer_name}}, thank you for your enquiry about {{destination}}. We'll get back to you shortly!"
   - **Stop Condition:** None (always sent unless phone invalid)

2. **Step 02 - First Follow-up**
   - **Timing:** 24 hours after Step 01
   - **Template:** "first_followup"
   - **Content:** "Hi {{customer_name}}, here are some amazing packages for {{destination}}. [Link to packages]. Need help planning? Call us at [phone]."
   - **Stop Condition:** If status is Converted or Lost

3. **Step 03 - Second Follow-up**
   - **Timing:** 72 hours after Step 02 (96 hours total from enrollment)
   - **Template:** "second_followup"
   - **Content:** "Hi {{customer_name}}, we have a special discount on {{destination}} packages this week! Book now and save. Call us: [phone]."
   - **Stop Condition:** If status is Converted, Lost, or lead opted out

#### 3.6.3 Drip Sequence Management (Admin)

**Sequence List View:**
- Display all drip sequences
- Table columns: name, status (enabled/disabled), steps count, enrolled leads count, actions
- Actions: View, Edit, Duplicate, Enable/Disable, Delete

**Create New Sequence:**
- Button: "Create Sequence"
- Form:
  - **Name** (required)
  - **Description** (optional)
  - **Trigger** (dropdown: Manual, Web Form, Status Change, etc.)
  - **Status** (enabled/disabled toggle)

**Sequence Builder (Add/Edit Steps):**
- Visual step-by-step builder
- Each step:
  - **Step Number** (auto-assigned, reorderable)
  - **Name/Label** (e.g., "Acknowledgement", "Follow-up 1")
  - **Delay** (time since previous step or enrollment)
    - Input: number field + unit dropdown (minutes, hours, days)
    - Example: "24 hours", "3 days"
  - **Template** (dropdown of approved WhatsApp templates)
  - **Stop Conditions** (checkboxes):
    - If lead status is Converted
    - If lead status is Lost
    - If lead opted out
    - If manual stop
  - **Actions:** Edit, Delete, Duplicate

- **Add Step** button at bottom
- **Save Sequence** button

**Sequence Actions:**
- **Enable/Disable:** Toggle sequence on/off
  - If disabled, no new enrollments, but existing enrollments continue until stopped
- **Delete Sequence:** With confirmation prompt
  - Cannot delete if leads are currently enrolled (stop enrollments first)

#### 3.6.4 Enrollment Management

**Auto-enrollment:**
- When trigger condition met (e.g., form submission)
- Create enrollment record:
  - Lead ID
  - Sequence ID
  - Enrollment Date
  - Current Step (0 initially)
  - Next Run Time (calculated based on Step 01 delay)
  - Status: Active

**Manual Enrollment:**
- In lead detail view, "Enroll in Drip Sequence" button
- Select sequence from dropdown
- Confirm
- Create enrollment record (same as auto)

**View Enrollments:**
- In sequence detail view, tab: "Enrolled Leads"
- Table: lead name, enrollment date, current step, next run time, status
- Filter by status (active, completed, stopped)

**Stop Enrollment:**
- Manual stop: In lead detail, "Stop Drip Sequence" button
  - Prompt for reason: manual, converted, lost, opt-out
  - Set enrollment status to "Stopped"
  - Set stop reason and timestamp
- Automatic stop: When stop condition met (checked before each step)

#### 3.6.5 Drip Scheduler & Execution

**Scheduler (Cron Job or Background Worker):**
- Runs every 5 minutes (or configurable interval)
- Query enrollments where:
  - Status = Active
  - Next Run Time ≤ Current Time
- For each enrollment:
  1. Load lead and sequence data
  2. Check stop conditions (see FR06.6)
  3. If not stopped:
     - Get current step template
     - Render template with lead data (replace variables)
     - Send WhatsApp message via API (FR05)
     - Log message in database
     - Log activity in lead timeline
     - Increment current step
     - Calculate next run time (current time + next step delay)
     - Update enrollment record
  4. If stopped: set enrollment status to "Stopped", log reason

**Idempotency:**
- Ensure each step is sent exactly once
- Use enrollment record's current step number
- Prevent duplicate sends if scheduler runs multiple times

**Error Handling:**
- If message send fails:
  - Log error
  - Set message status to "Failed"
  - Do not increment step (retry on next scheduler run)
  - After 3 failed attempts, stop enrollment with reason "Send Failure"

#### 3.6.6 Auto-stop Rules

**Stop Conditions (Evaluated Before Each Step):**
1. **Lead Status Changed to Converted:**
   - Stop all active enrollments for this lead
   - Reason: "Converted"
   - No further messages sent

2. **Lead Status Changed to Lost:**
   - Stop all active enrollments for this lead
   - Reason: "Lost"
   - No further messages sent

3. **Lead Opted Out:**
   - Stop all active enrollments for this lead
   - Reason: "Opt-out"
   - No further messages sent

4. **Manual Stop:**
   - Admin/staff manually stops enrollment
   - Reason: "Manual"

5. **Sequence Completed:**
   - All steps executed
   - Enrollment status: "Completed"
   - Reason: "Completed"

**Stop Logic:**
- Checked in scheduler before sending each step
- If any condition met:
  - Set enrollment status to "Stopped"
  - Set stop reason and timestamp
  - Skip sending current step
  - Log activity in lead timeline: "Drip sequence stopped: [reason]"

#### 3.6.7 Sequence Progress Tracking

**In Lead Detail View:**
- Section: "Drip Sequences"
- Display active and past enrollments
- Each enrollment shows:
  - Sequence name
  - Enrollment date
  - Status (active, stopped, completed)
  - Current step (e.g., "Step 2 of 3")
  - Next message scheduled time (if active)
  - Stop reason (if stopped)
  - Timeline of sent messages in this sequence

**In Sequence Detail View:**
- Metrics:
  - Total enrollments
  - Active enrollments
  - Completed enrollments
  - Stopped enrollments (by reason)
  - Average completion rate
  - Messages sent
  - Delivery rate
  - Read rate

**Reporting:**
- Admin can view sequence performance
- Identify which sequences are most effective
- Optimize templates and timing based on data

---

### 3.7 Admin & Staff Management (FR07)

#### 3.7.1 User List View (Admin Only)

**Display Table:**
- User ID
- Name
- Email
- Role (Admin, Staff)
- Status (Active, Inactive)
- Last Login
- Actions (Edit, Deactivate/Activate, Reset Password, Delete)

**Filters:**
- Role
- Status
- Search by name or email

#### 3.7.2 Create User (Admin Only)

**Form Fields:**
- **Name** (required)
- **Email** (required, unique, email format)
- **Password** (required, min 8 characters, strength indicator)
- **Confirm Password** (must match)
- **Role** (dropdown: Admin, Staff)
- **Status** (Active/Inactive toggle, default Active)

**Actions:**
- **Save:** Create user, send welcome email with login credentials
- **Cancel:** Discard

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

**Validation:**
- Email uniqueness check
- Password strength validation
- Display errors inline

#### 3.7.3 Edit User (Admin Only)

**Editable Fields:**
- Name
- Email (must remain unique)
- Role
- Status

**Non-editable:**
- User ID
- Created date
- Last login

**Actions:**
- Save changes
- Cancel

**Permissions:**
- Admin cannot change their own role to Staff (prevent lockout)

#### 3.7.4 Deactivate/Activate User (Admin Only)

**Deactivate:**
- Set status to "Inactive"
- User cannot log in
- Leads remain assigned (but inaccessible to deactivated user)
- Activity history preserved

**Reactivate:**
- Set status to "Active"
- User can log in again
- Access to previously assigned leads restored

**Confirmation:**
- Prompt before deactivation: "Are you sure? [User] will lose access immediately."

#### 3.7.5 Reset Password

**Admin-initiated Reset:**
- In user list, action: "Reset Password"
- Generate temporary password
- Send to user's email
- User must change password on next login

**User-initiated Reset (Self-service):**
- Login page: "Forgot Password?" link
- Enter email
- Send password reset link (expires in 1 hour)
- User clicks link, enters new password
- Password updated, link invalidated

#### 3.7.6 Delete User (Admin Only)

**Soft Delete:**
- Mark user as deleted (status = "Deleted")
- User cannot log in
- Record preserved in database (for audit)
- Leads remain in system (reassign to another user or leave unassigned)

**Hard Delete (Optional, Dangerous):**
- Permanently remove user from database
- Requires confirmation: "This action cannot be undone. Type DELETE to confirm."
- Not recommended if user has assigned leads

#### 3.7.7 Role-Based Access Control (RBAC)

**Backend Enforcement:**
- Every API endpoint checks user role and lead assignment
- Middleware validates:
  - Is user authenticated?
  - Does user have required role (Admin, Staff)?
  - If Staff, is lead assigned to this user?
- Unauthorized access returns: 403 Forbidden or redirect to dashboard

**Frontend Enforcement (UI):**
- Hide menu items and buttons based on role
- Staff users don't see:
  - CMS menu
  - User management menu
  - Unassigned leads in CRM
  - Drip sequence management
- Admin users see everything

**Direct URL Access:**
- If staff user tries to access `/admin/cms` or `/crm/leads/[unassigned-lead-id]`:
  - Backend returns 403 error
  - Frontend displays: "Access Denied" page or redirects to dashboard

**Activity Logging:**
- Log all access attempts (successful and failed)
- Admin can review access logs

---

## 4. Data Requirements

### 4.1 Database Entities

#### 4.1.1 User
- `id` (primary key, auto-increment)
- `name` (string, required)
- `email` (string, unique, required)
- `password_hash` (string, required)
- `role` (enum: Admin, Staff)
- `status` (enum: Active, Inactive, Deleted)
- `created_at` (timestamp)
- `last_login_at` (timestamp, nullable)

#### 4.1.2 PageContent
- `id` (primary key)
- `page_name` (string, unique: homepage, about, contact)
- `slug` (string, unique)
- `content` (text/JSON for structured content)
- `meta_title` (string)
- `meta_description` (string)
- `meta_keywords` (string)
- `canonical_url` (string)
- `og_title` (string)
- `og_description` (string)
- `og_image` (string, URL)
- `status` (enum: draft, published)
- `updated_by_user_id` (foreign key to User)
- `updated_at` (timestamp)

#### 4.1.3 TravelPackage
- `id` (primary key)
- `title` (string, required)
- `slug` (string, unique, required)
- `category` (string)
- `destination` (string)
- `duration_days` (integer)
- `starting_price` (decimal)
- `currency` (string, default "INR")
- `short_description` (text)
- `full_description` (text)
- `itinerary` (JSON: array of {day, title, description})
- `inclusions` (text)
- `exclusions` (text)
- `featured_image` (string, URL)
- `gallery_images` (JSON: array of {url, alt_text})
- `is_featured` (boolean, default false)
- `meta_title` (string)
- `meta_description` (string)
- `meta_keywords` (string)
- `canonical_url` (string)
- `og_title` (string)
- `og_description` (string)
- `og_image` (string)
- `status` (enum: draft, published)
- `created_by_user_id` (foreign key to User)
- `created_at` (timestamp)
- `updated_at` (timestamp)
- `publish_date` (timestamp, nullable)

#### 4.1.4 BlogPost
- `id` (primary key)
- `title` (string, required)
- `slug` (string, unique, required)
- `category` (string)
- `author_name` (string)
- `featured_image` (string, URL)
- `featured_image_alt` (string)
- `excerpt` (text)
- `content` (text)
- `tags` (string, comma-separated)
- `meta_title` (string)
- `meta_description` (string)
- `meta_keywords` (string)
- `canonical_url` (string)
- `og_title` (string)
- `og_description` (string)
- `og_image` (string)
- `status` (enum: draft, published)
- `created_by_user_id` (foreign key to User)
- `created_at` (timestamp)
- `updated_at` (timestamp)
- `publish_date` (timestamp, nullable)

#### 4.1.5 Lead
- `id` (primary key, auto-increment)
- `name` (string, required)
- `phone` (string, required)
- `email` (string, required)
- `destination` (string, nullable)
- `travel_dates` (string, nullable)
- `num_travelers` (integer, nullable)
- `additional_details` (text, nullable)
- `source` (enum: Web Form, Phone Call, Walk-in, Referral, Social Media, Other)
- `status` (enum: New, Contacted, Follow-up, Interested, Converted, Lost)
- `assigned_to_user_id` (foreign key to User, nullable)
- `next_followup_date` (date, nullable)
- `is_opted_out` (boolean, default false)
- `created_at` (timestamp)
- `updated_at` (timestamp)

#### 4.1.6 LeadActivity
- `id` (primary key)
- `lead_id` (foreign key to Lead, required)
- `user_id` (foreign key to User, nullable - null for automated actions)
- `activity_type` (enum: created, status_changed, note_added, whatsapp_sent, assigned, followup_set, drip_enrolled, drip_stopped, edited)
- `description` (text)
- `metadata` (JSON, optional: {old_status, new_status, template_name, etc.})
- `created_at` (timestamp)

#### 4.1.7 WhatsAppMessage
- `id` (primary key)
- `lead_id` (foreign key to Lead, required)
- `template_name` (string, required)
- `message_content` (text, rendered message)
- `external_message_id` (string, from WhatsApp API)
- `delivery_status` (enum: sent, delivered, read, failed)
- `failure_reason` (text, nullable)
- `sent_by_user_id` (foreign key to User, nullable - null for automated)
- `sent_at` (timestamp)
- `updated_at` (timestamp, for status updates)

#### 4.1.8 DripSequence
- `id` (primary key)
- `name` (string, required)
- `description` (text, nullable)
- `trigger` (enum: manual, web_form, status_change)
- `status` (enum: enabled, disabled)
- `created_by_user_id` (foreign key to User)
- `created_at` (timestamp)
- `updated_at` (timestamp)

#### 4.1.9 DripStep
- `id` (primary key)
- `sequence_id` (foreign key to DripSequence, required)
- `step_number` (integer, required)
- `step_name` (string)
- `delay_value` (integer, required)
- `delay_unit` (enum: minutes, hours, days)
- `template_name` (string, required)
- `stop_if_converted` (boolean)
- `stop_if_lost` (boolean)
- `stop_if_opted_out` (boolean)
- `created_at` (timestamp)
- `updated_at` (timestamp)

#### 4.1.10 SequenceEnrollment
- `id` (primary key)
- `lead_id` (foreign key to Lead, required)
- `sequence_id` (foreign key to DripSequence, required)
- `enrollment_date` (timestamp)
- `current_step` (integer, default 0)
- `next_run_time` (timestamp, nullable)
- `status` (enum: active, stopped, completed)
- `stop_reason` (enum: manual, converted, lost, opt_out, send_failure, completed, nullable)
- `stopped_at` (timestamp, nullable)

---

## 5. Non-Functional Requirements

### 5.1 Security

#### 5.1.1 Authentication & Authorization
- **Password Security:**
  - Use bcrypt or Argon2 for password hashing
  - Minimum password strength enforced
  - No plaintext password storage
  
- **Session Management:**
  - Secure session tokens (httpOnly, secure, sameSite cookies)
  - Session timeout after 30 minutes of inactivity
  - Logout clears session completely

- **Role-Based Access Control:**
  - Enforce permissions on every API endpoint
  - Backend validation (do not rely on frontend hiding alone)
  - Audit log of access attempts

#### 5.1.2 Data Protection
- **Input Validation:**
  - Sanitize all user inputs (SQL injection prevention)
  - Escape outputs (XSS prevention)
  - Validate file uploads (type, size, malicious content)
  
- **Sensitive Data:**
  - Encrypt sensitive fields in database (optional: phone, email)
  - Use HTTPS/TLS for all communications
  - Mask sensitive data in logs

- **API Security:**
  - WhatsApp API tokens stored securely (environment variables, not in code)
  - Webhook signature verification
  - Rate limiting on public endpoints (prevent brute force, DDoS)

#### 5.1.3 Compliance
- **Data Privacy:**
  - GDPR/DPDP Act considerations (if applicable)
  - Privacy policy link on enquiry form
  - User consent checkbox before form submission
  - Right to deletion (lead data deletion on request)

- **WhatsApp Compliance:**
  - Use only approved templates
  - Honor opt-out requests immediately
  - Do not spam customers

### 5.2 Performance

#### 5.2.1 Response Time
- **Public Website:**
  - Page load time < 3 seconds on 3G/4G
  - First Contentful Paint < 2 seconds
  - Time to Interactive < 4 seconds

- **Admin/CRM:**
  - Page load < 2 seconds
  - API responses < 500ms (average)
  - Search/filter results < 1 second

#### 5.2.2 Optimization
- **Frontend:**
  - Minified CSS/JS
  - Compressed images (WebP format where supported)
  - Lazy loading for images and blog posts
  - Browser caching for static assets

- **Backend:**
  - Database query optimization (indexes on frequently queried columns)
  - Caching layer for frequently accessed data (e.g., published packages)
  - Pagination for large datasets

#### 5.2.3 Scalability
- Modular architecture (can scale horizontally if needed)
- Database connection pooling
- Stateless backend (can add more servers behind load balancer)

### 5.3 Reliability

#### 5.3.1 Uptime
- Target: 99% uptime (excluding planned maintenance)
- Planned maintenance window: Sundays 2am-4am IST (notify users in advance)

#### 5.3.2 Error Handling
- **User-Facing Errors:**
  - Friendly error messages (no technical jargon)
  - Avoid exposing stack traces or sensitive info
  - Example: "Something went wrong. Please try again."
  
- **System Errors:**
  - Log all errors with details (timestamp, user, action, stack trace)
  - Alert admin for critical errors (email/SMS)
  
#### 5.3.3 Backup & Recovery
- **Database Backup:**
  - Daily automated backups
  - Retain backups for 30 days
  - Test restore process monthly

- **Media Backup:**
  - Backup uploaded images weekly
  - Store backups in separate location (S3, cloud storage)

#### 5.3.4 Retry Logic
- **WhatsApp API Calls:**
  - Retry failed sends up to 3 times with exponential backoff
  - Log failures after max retries

- **Drip Scheduler:**
  - Idempotent execution (safe to run multiple times)
  - Handle edge cases (server crash mid-execution)

### 5.4 Usability

#### 5.4.1 User Experience
- **Public Website:**
  - Intuitive navigation
  - Clear calls-to-action
  - Mobile-friendly (responsive design)
  - Accessible (WCAG 2.1 AA compliance target)

- **Admin/CRM:**
  - Clean, uncluttered interface
  - Consistent design patterns
  - Quick access to common actions (search, add lead, send message)
  - Help tooltips/documentation links

#### 5.4.2 Responsive Design
- Breakpoints: Mobile (<768px), Tablet (768px-1024px), Desktop (>1024px)
- Touch-friendly buttons and inputs on mobile
- Readable text without zooming

#### 5.4.3 Accessibility
- Semantic HTML
- Keyboard navigation support
- Screen reader compatibility (ARIA labels)
- Sufficient color contrast (WCAG AA)
- Alt text for all images

### 5.5 Maintainability

#### 5.5.1 Code Quality
- Follow coding standards and best practices
- Modular, reusable components
- Meaningful variable/function names
- Commented code where logic is complex

#### 5.5.2 Documentation
- **Technical Documentation:**
  - Architecture overview
  - Database schema with ER diagram
  - API documentation (endpoints, parameters, responses)
  - Setup and deployment guide

- **User Documentation:**
  - Admin manual (how to use CMS, manage leads, configure drip sequences)
  - Staff manual (how to use CRM)
  - FAQ

#### 5.5.3 Testing
- Unit tests for critical functions (at least 70% coverage)
- Integration tests for API endpoints
- End-to-end tests for key workflows (form submission, lead creation, drip enrollment)
- Manual QA testing before deployment

---

## 6. Technical Requirements

### 6.1 Technology Stack (Recommended)

#### 6.1.1 Frontend
- **Framework:** React.js or Vue.js
- **UI Library:** Material-UI, Ant Design, or Tailwind CSS
- **State Management:** Redux or Vuex
- **Routing:** React Router or Vue Router

#### 6.1.2 Backend
- **Language:** Node.js (Express) or Python (Django/Flask)
- **API:** RESTful API
- **Authentication:** JWT or session-based

#### 6.1.3 Database
- **Primary:** PostgreSQL or MySQL (relational database)
- **Caching:** Redis (optional, for session storage and caching)

#### 6.1.4 Hosting & Deployment
- **Cloud Provider:** AWS, Google Cloud, or DigitalOcean
- **Server:** EC2, Compute Engine, or Droplet
- **Static Assets:** S3, Cloud Storage, or CDN
- **Domain & SSL:** Client-provided domain, Let's Encrypt SSL

#### 6.1.5 Version Control
- Git repository (GitHub, GitLab, or Bitbucket)
- Branching strategy: main (production), develop (staging), feature branches

### 6.2 Development Environment

#### 6.2.1 Local Setup
- Docker for database and dependencies (optional)
- Environment variables file (.env) for configuration
- Seed data script for testing

#### 6.2.2 Staging Environment
- Separate staging server for testing before production
- Staging database (copy of production schema, test data)
- Access restricted (password-protected or IP whitelist)

#### 6.2.3 Production Environment
- Production server with security hardened
- Automated deployment (CI/CD pipeline preferred)
- Monitoring and logging (error tracking, uptime monitoring)

### 6.3 Third-Party Services

#### 6.3.1 Meta WhatsApp Business API
- Cloud API (official)
- Business Account and Phone Number (client-provided)
- Webhook for status updates

#### 6.3.2 Google Analytics 4
- Property created and tracking ID provided by client
- GA4 events configured as per FR03.3

#### 6.3.3 Google Search Console
- Site verification
- Sitemap submitted

#### 6.3.4 Email Service (Optional)
- For sending welcome emails, password reset links
- Use SendGrid, Mailgun, or SMTP

---

## 7. Integration Requirements

### 7.1 Meta WhatsApp Business API

#### 7.1.1 Setup
- Register business with Meta Business Manager
- Create WhatsApp Business Account
- Get phone number approved
- Generate access token
- Configure webhook URL and verification token
- Create and get approval for message templates

#### 7.1.2 API Endpoints Used
- **Send Message:** `POST /messages`
- **Get Templates:** `GET /message_templates`
- **Webhook (Incoming):** `POST /webhooks/whatsapp-status` (our endpoint)

#### 7.1.3 Data Flow
1. User submits form → Lead created → Drip enrollment → Scheduler triggers message send
2. Backend calls WhatsApp API → Message sent
3. WhatsApp API sends status updates to our webhook
4. Webhook updates message status in database

### 7.2 Google Analytics 4

#### 7.2.1 Setup
- Include GA4 tracking script on all public pages
- Configure custom events (see FR03.3)

#### 7.2.2 Events Tracking
- `form_submission` fired on successful enquiry form submission
- `whatsapp_click` fired when WhatsApp button clicked
- `package_view` fired on package detail page load
- `page_view` automatic

### 7.3 Google Search Console

#### 7.3.1 Setup
- Verify domain ownership (HTML file or DNS record)
- Submit sitemap.xml
- Monitor crawl errors, search performance

---

## 8. Out of Scope

The following features are explicitly **not included** in this project:

### 8.1 Excluded Features
- Online booking engine with real-time availability
- Payment gateway integration
- Flight, hotel, or car rental APIs
- Customer login portal / customer dashboard
- Mobile applications (iOS/Android)
- Two-way WhatsApp inbox (inbound message handling)
- Advanced business intelligence or analytics dashboards
- Multi-language support (initially English only)
- Multi-branch or franchise management
- ERP/accounting system integration
- Inventory management
- AI chatbot
- Social media posting automation
- Email marketing campaigns (beyond transactional emails)

### 8.2 Ongoing Services (Post-Launch)
- Content writing (blog posts, package descriptions)
- Graphic design (images, videos)
- SEO services (keyword research, link building, content optimization)
- Google Ads / Facebook Ads campaign management
- SLA-based technical support or maintenance
- Feature enhancements beyond initial scope
- Server maintenance and updates (unless separate retainer)

---

## 9. Acceptance Criteria

The project will be considered complete and ready for handover when the following criteria are met:

### 9.1 Public Website
✅ Homepage displays CMS-managed banners and featured packages  
✅ Package listing and detail pages render correctly with all data  
✅ Blog listing and post pages render correctly  
✅ Enquiry form captures data, creates lead, and fires GA4 event  
✅ WhatsApp button opens chat with agency number and fires GA4 event  
✅ All pages are mobile-responsive  
✅ All images have alt text  

### 9.2 CMS
✅ Admin can create, edit, publish, and delete packages  
✅ Admin can create, edit, publish, and delete blog posts  
✅ Admin can manage homepage banners  
✅ Published content appears on public site immediately  
✅ SEO fields save and render correctly on public pages  

### 9.3 SEO & Analytics
✅ Clean URLs implemented (no query params)  
✅ Sitemap.xml auto-generated and accessible  
✅ Robots.txt present and correct  
✅ JSON-LD structured data present on relevant pages  
✅ Canonical tags present  
✅ GA4 tracking active, custom events firing correctly  
✅ Search Console verified and sitemap submitted  

### 9.4 CRM
✅ Dashboard displays correct lead counts and metrics  
✅ Form submissions create leads with status "New"  
✅ Admin can manually add leads  
✅ Leads can be assigned to staff users  
✅ Staff users see only assigned leads (access control verified)  
✅ Lead status can be changed, logged in activity timeline  
✅ Notes can be added to leads  
✅ Search and filters work correctly  
✅ Activity timeline displays all actions accurately  

### 9.5 WhatsApp Integration
✅ Approved templates fetched and displayed  
✅ Manual WhatsApp message can be sent from lead detail  
✅ Message logged in database with status "Sent"  
✅ Webhook receives and processes status updates (delivered, read, failed)  
✅ Message history displays in lead detail with correct statuses  
✅ Failed messages logged with failure reason  

### 9.6 Drip Sequences
✅ Baseline drip sequence (3 steps) created and enabled  
✅ Form submission auto-enrolls lead in baseline sequence  
✅ Drip scheduler sends Step 01 immediately (within 1 minute)  
✅ Subsequent steps sent at correct intervals (24h, 72h)  
✅ Setting lead status to "Converted" stops active drip sequences  
✅ Setting lead status to "Lost" stops active drip sequences  
✅ Opting out stops active drip sequences  
✅ Sequence progress visible in lead detail view  
✅ Admin can create new sequences with custom steps  
✅ Admin can enable/disable sequences  

### 9.7 Admin & Staff Management
✅ Admin can create staff users  
✅ Admin can edit and deactivate users  
✅ Admin can reset passwords  
✅ Staff users cannot access CMS (UI hidden, backend blocked)  
✅ Staff users cannot access unassigned leads (backend enforced)  
✅ Access logs capture unauthorized attempts  

### 9.8 Testing & QA
✅ All workflows tested end-to-end (form submission → lead creation → drip enrollment → message send → status update)  
✅ No critical bugs  
✅ Cross-browser compatibility (Chrome, Firefox, Safari, Edge)  
✅ Mobile responsiveness verified on iOS and Android  
✅ Security audit passed (input validation, XSS, SQL injection, auth checks)  

### 9.9 Documentation & Handover
✅ Admin manual provided (PDF or wiki)  
✅ Staff manual provided  
✅ Technical documentation (architecture, API, database schema)  
✅ Setup guide for future deployments  
✅ Credentials provided (admin login, database, hosting, API keys)  
✅ Training session conducted (admin and staff)  

---

## 10. Assumptions & Dependencies

### 10.1 Assumptions
- Client provides domain, hosting, and SSL certificate
- Client has or will create Meta Business Manager and WhatsApp Business Account
- Client provides brand assets (logo, images, company text)
- Client provides initial content (10 packages, 5 blog posts)
- Templates will be approved by Meta within Phase 1
- Client is available for timely reviews and approvals
- Hosting environment supports Node.js/Python and PostgreSQL/MySQL
- GA4 and Search Console accounts created by client
- Project follows 6-week timeline (adjustable based on kickoff agreement)

### 10.2 Dependencies
- **Meta WhatsApp API:** Approval of business account and message templates
- **Client Content:** Timely provision of text, images, and package details
- **Third-Party Services:** Uptime and availability of Meta API, Google services
- **Hosting:** Adequate server resources (CPU, RAM, storage, bandwidth)
- **Domain & DNS:** Configured and pointing to hosting server

### 10.3 Risks
- **Template Rejection:** Meta rejects or delays message template approval
  - **Mitigation:** Submit templates early in Phase 1, have alternative templates ready
  
- **Scope Creep:** Client requests features beyond agreed SRS
  - **Mitigation:** Formal change request process, adjust timeline/budget accordingly
  
- **Content Delay:** Client delays providing content, affecting timeline
  - **Mitigation:** Set hard deadlines, use placeholder content for development, CMS allows post-launch content addition
  
- **API Rate Limits:** WhatsApp API rate limits exceeded due to high lead volume
  - **Mitigation:** Implement queue system, monitor usage, upgrade API tier if needed

---

## 11. Success Metrics

Post-launch, success will be measured by:

- **Lead Capture:**
  - Number of enquiries per week/month
  - Conversion rate (enquiries → booked customers)
  
- **Engagement:**
  - Website traffic (GA4 metrics)
  - Average session duration
  - Pages per session
  - Blog post views
  
- **WhatsApp Automation:**
  - Drip sequence completion rate
  - Message delivery rate (% delivered vs sent)
  - Message read rate (% read vs delivered)
  - Response rate (if tracking inbound replies)
  
- **Operational Efficiency:**
  - Time saved by staff (automated follow-ups vs manual)
  - Lead response time (time from enquiry to first contact)
  - CRM adoption rate (staff actively using system)

---

## 12. Glossary

| Term | Definition |
|------|------------|
| **CMS** | Content Management System - interface for managing website content |
| **CRM** | Customer Relationship Management - system for managing leads and customer interactions |
| **Lead** | Potential customer who has submitted an enquiry or been manually entered |
| **Drip Sequence** | Automated series of messages sent over time to nurture leads |
| **Enrollment** | A lead's participation in a drip sequence |
| **Template** | Pre-approved WhatsApp message format required by Meta API |
| **Webhook** | HTTP callback that receives real-time status updates from WhatsApp API |
| **SEO** | Search Engine Optimization - practices to improve search rankings |
| **GA4** | Google Analytics 4 - web analytics platform |
| **JSON-LD** | Structured data format for search engines |
| **Open Graph** | Metadata protocol for social media sharing |
| **WCAG** | Web Content Accessibility Guidelines |
| **RBAC** | Role-Based Access Control - permission system based on user roles |

---

**Document Version:** 1.0  
**Last Updated:** December 2024  
**Author:** Hustlify Digital  
**Status:** Draft for Review
