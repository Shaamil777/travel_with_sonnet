    # WhatsApp Drip & Follow-up Guide

    ## 1. Introduction

    This guide describes the WhatsApp drip-sequence implementation currently present in **Travel with Sonnet**, a travel-agency CRM. It separates three things:

    | Label | Meaning |
    |---|---|
    | **Implemented** | Verified in the current Prisma schema or TypeScript application code. |
    | **Baseline/SRS** | Required or described by the CRM functional blueprint, but not necessarily fully represented in code. |
    | **Recommendation** | A proposed operating or product practice for a future implementation. |

    The existing baseline is an outbound, template-based WhatsApp follow-up system. It stores message logs, receives delivery-status callbacks, enrolls leads into drip sequences, and stops active enrollments for selected lead outcomes. A complete two-way WhatsApp customer inbox is not confirmed as part of the baseline scope.

    ## 2. Existing WhatsApp Integration Architecture

    The current flow is:

    1. A public enquiry is submitted to `POST /api/leads/public`.
    2. The route creates a `Lead` with `source = WEB_FORM` and `status = NEW`.
    3. `enrollLeadInPrimaryDrip()` finds the oldest enabled `DripSequence` whose `trigger = WEB_FORM`.
    4. `enrollLeadInSequence()` creates a `SequenceEnrollment`. If the first step has a zero delay, it sends immediately; otherwise it schedules `nextRunTime`.
    5. `POST /api/sequences/run` calls `runDueDripSteps()` for active enrollments whose `nextRunTime` is due.
    6. `sendAndLogWhatsAppTemplate()` calls `dispatchWhatsAppTemplate()`, then stores a `WhatsAppMessage` and a `LeadActivity` entry.
    7. In live mode, the integration posts a template payload to Meta Graph API v21.0 at `/{WHATSAPP_PHONE_NUMBER_ID}/messages`. In sandbox mode, it creates a simulated external message ID and does not call Meta.
    8. `POST /api/webhooks/whatsapp` maps Meta status callbacks to the local `MessageStatus` enum and updates messages by `externalMessageId`.

    The relevant runtime environment variables are `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, and `CRON_SECRET`. The application uses sandbox mode when the phone-number ID or access token is not configured.

    ## 3. What is a WhatsApp Drip Sequence?

    A WhatsApp Drip Sequence is an ordered set of approved message-template steps sent to a lead over time. The CRM stores the sequence definition, the delay before each step, the template name, and the lead's progress.

    ### Travel example

    A traveller submits a Kerala holiday enquiry. The CRM creates the lead and enrolls the lead in the enabled web-form sequence:

    - immediately: acknowledge the enquiry;
    - 24 hours later: offer itinerary and package assistance;
    - 72 hours after the previous step is scheduled by the seed configuration: send an offer/callback message.

    The implementation calculates each next run from the time the preceding step is processed. Therefore, the third seed step is scheduled 72 hours after Step 2 is processed, not necessarily 72 hours after the original enquiry. The SRS describes the baseline as immediate, 24 hours after submission, and 72 hours after submission; this difference should be resolved before treating the timestamps as a strict SRS acceptance rule.

    ## 4. How Drip Sequences Work in Travel with Sonnet

    ```mermaid
    flowchart TD
        A[Website enquiry] --> B[POST /api/leads/public]
        B --> C[Create Lead: WEB_FORM, NEW]
        C --> D[Find oldest enabled WEB_FORM sequence]
        D --> E[Create SequenceEnrollment]
        E --> F{First step delay is zero?}
        F -->|Yes| G[Send template and create WhatsAppMessage]
        F -->|No| H[Set nextRunTime]
        G --> I[Schedule following step]
        H --> J[POST /api/sequences/run]
        I --> J
        J --> K{Lead eligible and step due?}
        K -->|No: opt-out, converted, lost, disabled sequence| L[Skip or stop enrollment]
        K -->|Yes| M[Claim step with optimistic update]
        M --> N[Send template and log result]
        N --> O{More steps?}
        O -->|Yes| I
        O -->|No| P[COMPLETED / COMPLETED]
        Q[Meta status webhook] --> R[Update WhatsAppMessage status]
    ```

    ### 4.1 DripSequence

    Prisma model: `DripSequence`; database table: `drip_sequences`.

    | Field | Type/default | Purpose |
    |---|---|---|
    | `id` | `String`, CUID | Sequence identifier. |
    | `name` | `String` | Human-readable name. |
    | `description` | `String?` | Optional description. |
    | `trigger` | `SequenceTrigger` | `MANUAL`, `WEB_FORM`, or `STATUS_CHANGE`. |
    | `status` | `SequenceStatus`, default `ENABLED` | `ENABLED` or `DISABLED`. |
    | `createdByUserId` | `String` | Creator and foreign key to `User`. |
    | `createdAt`, `updatedAt` | `DateTime` | Audit timestamps. |

    Relationships: one `DripSequence` has many `DripStep` records and many `SequenceEnrollment` records. Disabling a sequence causes the runner to skip it; the code does not automatically mark all existing active enrollments as stopped merely because the sequence is disabled.

    ### 4.2 DripStep

    Prisma model: `DripStep`; database table: `drip_steps`.

    | Field | Type/default | Purpose |
    |---|---|---|
    | `id` | `String`, CUID | Step identifier. |
    | `sequenceId` | `String` | Parent sequence foreign key. Cascade delete is configured. |
    | `stepNumber` | `Int` | One-based order. |
    | `stepName` | `String?` | Optional label. |
    | `delayValue` | `Int` | Numeric delay. |
    | `delayUnit` | `DelayUnit` | `MINUTES`, `HOURS`, or `DAYS`. |
    | `templateName` | `String` | WhatsApp template name sent to Meta/local sandbox. |
    | `stopIfConverted` | `Boolean`, default `false` | Stop before this step for a converted lead when enabled. |
    | `stopIfLost` | `Boolean`, default `false` | Stop before this step for a lost lead when enabled. |
    | `stopIfOptedOut` | `Boolean`, default `true` | Stop before this step for an opted-out lead when enabled. |
    | `createdAt`, `updatedAt` | `DateTime` | Audit timestamps. |

    The delay is converted to milliseconds by `computeNextRunTime()`. The runner uses the next step's delay after a successful claim, so the delay is relative to runner processing time.

    ### 4.3 SequenceEnrollment

    Prisma model: `SequenceEnrollment`; database table: `sequence_enrollments`.

    | Field | Type/default | Purpose |
    |---|---|---|
    | `id` | `String`, CUID | Enrollment identifier. |
    | `leadId`, `sequenceId` | `String` | Foreign keys to `leads` and `drip_sequences`; both cascade on delete. |
    | `enrollmentDate` | `DateTime`, default `now()` | Enrollment timestamp. |
    | `currentStep` | `Int`, default `0` | Number of completed/claimed steps; also acts as the zero-based index of the next step for the runner. |
    | `nextRunTime` | `DateTime?` | Timestamp after which the runner may process the next step. |
    | `status` | `EnrollmentStatus`, default `ACTIVE` | `ACTIVE`, `STOPPED`, or `COMPLETED`. |
    | `stopReason` | `StopReason?` | `MANUAL`, `CONVERTED`, `LOST`, `OPT_OUT`, `SEND_FAILURE`, or `COMPLETED`. |
    | `stoppedAt` | `DateTime?` | Time the enrollment was stopped or completed. |

    There is an index on `(status, nextRunTime)` and an index on `leadId`, which support due-step lookup and lead history lookup.

    ### 4.4 Sequence Execution API

    `POST /api/sequences/run` is the execution endpoint. It accepts either:

    - an authenticated CRM Admin request; or
    - a scheduled request with `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret`.

    `runDueDripSteps()` selects up to 100 enrollments where `status = ACTIVE` and `nextRunTime <= now`, ordered by `nextRunTime`.

    For each enrollment:

    1. It selects `sequence.steps[currentStep]`. `currentStep` is a completed-step count, while the array is zero-indexed.
    2. If the sequence is disabled, it skips the enrollment without sending.
    3. If no step exists, it marks the enrollment `COMPLETED`, sets `stopReason = COMPLETED`, clears `nextRunTime`, and increments the completion count.
    4. It evaluates that step's opt-out, converted, and lost flags before sending.
    5. It claims the step with `updateMany` requiring the enrollment to remain `ACTIVE` and `currentStep` to remain unchanged. If another worker already advanced it, the claim count is zero and no duplicate send is made by this runner invocation.
    6. It advances `currentStep`, calculates the next run time from the following step, and marks the enrollment `COMPLETED` immediately when there is no following step.
    7. It sends and logs the WhatsApp template.
    8. If dispatch fails, it changes the enrollment to `STOPPED` with `stopReason = SEND_FAILURE`. The failed message is still stored with `deliveryStatus = FAILED` and `failureReason`.

    Important reliability detail: the step claim happens before the external WhatsApp request. This prevents concurrent runner calls from claiming the same step twice, but a process crash after the claim and before the send could leave progress advanced without a sent message. A future hardening task should use an explicit dispatch state/idempotency key or a durable outbox.

    ### 4.5 Automatic Stop Conditions

    | Requested condition | Actual implementation | Effect |
    |---|---|---|
    | `CONVERTED` | Implemented as `LeadStatus.CONVERTED` and `StopReason.CONVERTED`. | Lead PATCH calls `stopActiveEnrollmentsForLead`; the runner also stops before a step when that step's `stopIfConverted` is true. |
    | `LOST` | Implemented as `LeadStatus.LOST` and `StopReason.LOST`. | Same pattern as converted. |
    | `OPT_OUT` | Implemented through `Lead.isOptedOut = true` and `StopReason.OPT_OUT`. | Lead PATCH stops all active enrollments; enrollment and send helpers reject opted-out leads; step checks also stop before sending when enabled. |
    | `INELIGIBLE` | **Not implemented.** It is not in `StopReason`, `LeadStatus`, or the checked stop logic. | No automatic enrollment stop can be recorded with this reason. It needs a schema/application decision before use. |
    | `MANUALLY_REMOVED` | **Not implemented as a stop reason.** | The UI/API manual STOP and PAUSE actions both write `status = STOPPED`, `stopReason = MANUAL`, clear `nextRunTime`, and set `stoppedAt`. Deleting a lead cascades the enrollment instead of retaining a stop record. |
    | Normal completion | Implemented as `status = COMPLETED`, `stopReason = COMPLETED`. | Occurs after the final step is claimed/sent successfully or when no next step exists. |
    | Send failure | Implemented as `status = STOPPED`, `stopReason = SEND_FAILURE`. | No automatic retry of the enrollment is performed. |

    The lead update route automatically stops active enrollments when a lead becomes `CONVERTED`, `LOST`, or opted out. Other status changes such as `CONTACTED`, `FOLLOW_UP`, and `INTERESTED` do not stop a sequence.

    ## 5. Database Structure

    ### 5.1 whatsapp_messages

    Prisma model: `WhatsAppMessage`; database table: `whatsapp_messages`.

    | Field | Type/default | Meaning |
    |---|---|---|
    | `id` | `String`, CUID | Local message ID. |
    | `leadId` | `String` | Related lead; cascade delete. |
    | `templateName` | `String` | Template identifier. |
    | `messageContent` | `String` | Rendered local preview/content. |
    | `externalMessageId` | `String?` | Meta message ID or sandbox ID. |
    | `deliveryStatus` | `MessageStatus`, default `SENT` | `SENT`, `DELIVERED`, `READ`, or `FAILED`. |
    | `failureReason` | `String?` | Error text for a failed send/delivery. |
    | `sentByUserId` | `String?` | Optional local sender ID. |
    | `sentAt`, `updatedAt` | `DateTime` | Dispatch and update timestamps. |

    The current webhook updates one row by `externalMessageId`. It does not store a separate status-history table or delivery/read timestamps. Since a later `READ` callback overwrites `DELIVERED`, `DELIVERED` and `READ` are not mutually exclusive historical events in this table; they are current status values.

    The three seeded sequence templates are:

    | Step | Template | Local preview purpose |
    |---|---|---|
    | 1 | `enquiry_acknowledgement_v1` | Thank the customer for enquiring about the destination. |
    | 2 | `itinerary_assistance_v1` | Offer curated itineraries and pricing options. |
    | 3 | `offer_callback_v1` | Mention upcoming departures and invite a reply or callback. |

    The actual Meta account must contain approved templates with matching names. The local `crmConstants.ts` definitions are previews and do not prove that Meta has approved or published the templates.

    ### 5.2 sequence_enrollments

    `sequence_enrollments` is the progress table described in Section 4.3. It is the source for operational counts such as active, stopped, and completed enrollments. It is not a message-delivery table, so message KPIs must join or separately aggregate `whatsapp_messages` by `leadId` and, where available, correlate the message context/activity with the sequence step.

    ## 6. Drip & Follow-up Performance KPIs

    The formulas below must account for the current status model. In this implementation, a `READ` status replaces `DELIVERED`; it is not an additional row. Therefore, the count of messages that reached a recipient is `DELIVERED + READ` among current rows.

    ### 6.1 Delivery Rate

    **Recommended implementation formula:**

    ```text
    Delivery Rate = (current DELIVERED + current READ) / messages with a send attempt × 100
    ```

    For the SRS-style denominator, use current rows with `SENT`, `DELIVERED`, `READ`, or `FAILED` as the message population, and do not count `READ` again as `DELIVERED`.

    Example: 80 message rows exist: 50 are `DELIVERED`, 20 are `READ`, 5 are still `SENT`, and 5 are `FAILED`.

    ```text
    (50 + 20) / 80 × 100 = 87.5%
    ```

    This measures how much of the attempted follow-up reached the recipient. It helps identify invalid numbers, blocked recipients, template problems, and Meta delivery issues.

    ### 6.2 Read Rate

    Because `READ` replaces `DELIVERED` in the current table, the practical formula is:

    ```text
    Read Rate = current READ / (current DELIVERED + current READ) × 100
    ```

    Example: 20 messages are currently `READ` and 50 are currently `DELIVERED`:

    ```text
    20 / (50 + 20) × 100 = 28.6%
    ```

    This measures engagement among delivered-or-read messages. A future status-history design could instead calculate `READ / all messages that ever reached DELIVERED`, but the current schema cannot reconstruct that history after `DELIVERED` is overwritten.

    ### 6.3 Failure Rate

    ```text
    Failure Rate = current FAILED / total message rows × 100
    ```

    Example: 5 failed rows out of 80 total message rows:

    ```text
    5 / 80 × 100 = 6.25%
    ```

    The local `failureReason` should be grouped to distinguish invalid phone numbers, API authentication/configuration issues, rejected templates, network failures, and Meta delivery failures. The send helper retries live API calls at most once for non-4xx errors; 4xx errors are not retried. A failed dispatch stops the enrollment with `SEND_FAILURE`.

    ### 6.4 Drip Completion vs Conversion Stop Rate

    Use `sequence_enrollments.status` and `sequence_enrollments.stopReason`, not WhatsApp message status, for this KPI.

    ```text
    Normal completion count = enrollments where status = COMPLETED and stopReason = COMPLETED
    Conversion stop count = enrollments where status = STOPPED and stopReason = CONVERTED
    ```

    Example for 100 enrollments:

    - 55 have `status = COMPLETED` and `stopReason = COMPLETED`.
    - 20 have `status = STOPPED` and `stopReason = CONVERTED`.
    - 15 have `LOST`, 5 have `OPT_OUT`, and 5 have `SEND_FAILURE`.

    ```text
    Normal completion rate = 55 / 100 × 100 = 55%
    Conversion-stop rate = 20 / 100 × 100 = 20%
    ```

    A normal completion means the lead reached the end of the configured sequence. A conversion stop means the lead became converted before the pending sequence ended; it is usually a positive sales outcome and should not be treated as an automation failure. The current schema can measure this distinction, but it cannot identify the exact conversion revenue or whether conversion was caused by a particular message without additional attribution fields.

    Travel agencies can use these KPIs to compare template quality, identify delivery problems, decide whether intervals are too aggressive, and measure whether automation supports sales without replacing human advisors.

    ## 7. Recommended Travel Agency Follow-up Cadence

    The existing baseline is the three-step sequence in the seed file. The seven-day reminder below is a recommendation only and must not be treated as existing functionality.

    | Step | Timing | Existing or recommended | Purpose and message |
    |---|---|---|---|
    | 1 | Immediately | **Existing baseline** | Acknowledge the enquiry, name the destination, set an expectation that a coordinator will contact the traveller. |
    | 2 | 24 hours after submission/initial follow-up | **Existing baseline** | Offer an itinerary and pricing conversation; ask a simple question that encourages a reply. |
    | 3 | 72 hours after submission in the SRS; 72 hours after the preceding scheduled step in current seed execution | **Existing baseline, timing needs clarification** | Offer help, a callback, or relevant departure information. Avoid unsupported urgency or misleading scarcity. |
    | 4 | 7 days | **Recommended addition, not confirmed** | A final polite reminder with a clear way to reply, call, or stop future messages. |

    Recommended operating rules:

    - Send the first acknowledgement as soon as the enquiry succeeds, but only if the customer has provided the required WhatsApp consent and has not opted out.
    - Use the 24-hour message to provide useful planning help rather than repeating the first message.
    - Use the 72-hour message to offer a human callback or a relevant package option.
    - Add a seven-day reminder only after confirming consent, template approval, and a business decision about whether this is a marketing or utility communication.
    - Stop when the lead converts, is marked lost, opts out, or a human agent takes ownership and chooses to stop the automation.
    - Keep the cadence short and relevant. If the customer replies, the CRM should pause or route automation according to the agency's agreed human-handoff policy. The current drip code does not automatically pause a sequence because of an inbound reply; the WhatsApp AI path has separate reply-handling behavior.

    ## 8. Meta WhatsApp Business Compliance

    Compliance decisions must be checked against Meta's current documentation and applicable local law before production use. The links below are official Meta sources.

    ### 8.1 WhatsApp Business Cloud API

    Meta's Cloud API is the hosted WhatsApp Business Platform API. The application currently uses a Graph API `POST` request to the phone-number ID's `/messages` endpoint with:

    - a Bearer access token;
    - `messaging_product = whatsapp`;
    - the recipient phone number;
    - `type = template`;
    - a template name, language code, and body parameters.

    Access tokens, phone-number IDs, app secrets, and webhook verification tokens must remain in server-side secrets and must not be exposed to the browser or committed to source control. Webhooks should be served over HTTPS, verified with Meta's challenge, and authenticated with the `x-hub-signature-256` HMAC when an app secret is configured.

    Meta's official overview shows the Cloud API message endpoint and Bearer-token request shape: [WhatsApp Business Platform overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview). Meta also documents that Cloud API is hosted by Meta, reducing the need for the business to operate the API infrastructure: [Cloud API vs. On-Premises API](https://developers.facebook.com/docs/whatsapp/cloud-vs-onprem/).

    The current webhook handles outbound status callbacks for `sent`, `delivered`, `read`, and `failed`, and can also process inbound text messages when `WHATSAPP_APP_SECRET` is configured. Inbound conversation storage and the full CRM inbox are outside the confirmed baseline scope.

    ### 8.2 24-Hour Customer Service Window

    The customer-service window starts when the customer messages the business on WhatsApp. During the open window, a business can respond with free-form customer-care messages subject to WhatsApp policies. After the window expires, proactive outbound messages generally require an approved template; a drip scheduler must not assume that a website form submission alone opens the customer-service window.

    The baseline code always sends a `template` payload, which is the safer technical shape for scheduled outbound follow-up. It does not store a customer-last-inbound timestamp or evaluate the 24-hour window before dispatch, so compliance with that timing rule still needs an operational/provider decision and, if required, a future data-model change.

    See Meta's [WhatsApp Business Policy](https://business.whatsapp.com/policy) and the [WhatsApp Business Platform overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview). Policies and product rules can change; verify them at implementation time.

    ### 8.3 Approved WhatsApp Templates

    A template is a pre-defined WhatsApp message with a name, language, category, body, optional header/footer/buttons, and placeholder examples. Meta reviews templates and can assign statuses such as `APPROVED`, `PENDING`, `REJECTED`, `PAUSED`, or `DISABLED`. The local template names (`enquiry_acknowledgement_v1`, `itinerary_assistance_v1`, and `offer_callback_v1`) are only local configuration values; they must match approved templates in the WhatsApp Business Account.

    Use templates for scheduled or proactive messages outside an open customer-service window. Keep the content truthful, relevant to the enquiry, and aligned with the consent the customer gave. Template approval is not implemented as a local database workflow; the project assumes the names are configured correctly in Meta.

    Official reference: [WhatsApp Business Account message templates](https://developers.facebook.com/docs/graph-api/reference/whats-app-business-account/message_templates).

    ### 8.4 Customer Opt-out

    An opt-out means the customer has asked not to receive further WhatsApp messages. It can be communicated in WhatsApp or through another channel. The business should record the preference, stop automated messaging, and avoid re-enrolling the customer until a valid new consent exists.

    The current CRM represents this as `Lead.isOptedOut`. When set to `true`, lead updates stop active enrollments with `stopReason = OPT_OUT`; new enrollment is rejected; and the send helper throws before dispatch. The webhook's inbound text handling does not itself parse words such as “STOP” into `isOptedOut`; that remains a missing automation/compliance detail unless handled by a human or another service.

    Meta's policy requires businesses to respect requests to block, discontinue, or opt out of communications and remove those people from relevant contact lists: [WhatsApp Business Policy](https://business.whatsapp.com/policy).

    ### 8.5 Failed Message Handling

    The current implementation:

    - validates the normalized phone number and stores an invalid-number failure locally;
    - sends through Meta with a Bearer token in live mode;
    - retries up to two attempts for network errors and non-4xx responses;
    - does not retry 4xx client/template errors;
    - stores a local message row even when dispatch fails;
    - stores `failureReason` for local/API/webhook errors;
    - maps Meta status callbacks by `externalMessageId`;
    - stops the enrollment after a failed drip dispatch with `SEND_FAILURE`.

    Recommended production safeguards are to log request correlation IDs without logging access tokens, use bounded exponential backoff for transient failures, avoid retrying permanent template/permission errors, preserve an idempotency key per enrollment step, and alert staff when failures exceed a threshold. The current claim-before-send runner prevents many duplicate sends but does not provide a complete durable outbox or retry queue.

    ## 9. Automation Stop and Pause Rules

    Current behavior:

    - **Automatic stop:** `CONVERTED`, `LOST`, and `OPT_OUT` stop active enrollments and clear `nextRunTime`.
    - **Manual stop:** the enrollment API writes `STOPPED` with `stopReason = MANUAL`.
    - **Pause action:** the current API treats `PAUSE` the same as manual stop; there is no `PAUSED` enum.
    - **Sequence disabled:** the runner skips due enrollments while disabled; it does not automatically rewrite them to `STOPPED`.
    - **Send failure:** the enrollment becomes `STOPPED` with `SEND_FAILURE`.
    - **Completion:** the final successful step results in `COMPLETED` with `stopReason = COMPLETED`.
    - **Inbound reply:** no confirmed automatic drip pause is performed by the sequence runner.
    - **Ineligible/manual removal reasons:** no corresponding enum values or automatic handlers exist.

    For Part 2, consider deciding whether to add explicit `INELIGIBLE`, `MANUALLY_REMOVED`, and `PAUSED` states, whether disabling a sequence should stop or merely suspend existing enrollments, and how an inbound human reply should hand off a lead.

    ## 10. Scope Boundaries

    ### Confirmed baseline scope

    - Outbound WhatsApp template messaging.
    - Local WhatsApp message logs in `whatsapp_messages`.
    - Delivery-status tracking through the WhatsApp webhook.
    - Automated multi-step drip sequences.
    - Sequence enrollment and scheduled execution.
    - Automatic stop conditions for converted, lost, and opted-out leads.
    - Manual enrollment and manual stop through the CRM API.

    ### Not confirmed in the baseline

    - A complete two-way WhatsApp conversation inbox in the CRM.
    - A local 24-hour window tracker based on last inbound message.
    - Automatic parsing of inbound `STOP`/opt-out language.
    - Explicit `INELIGIBLE`, `MANUALLY_REMOVED`, or `PAUSED` stop-reason values.
    - Persistent delivery-status history or delivery/read timestamps.
    - Campaign attribution, message-level conversion attribution, revenue reporting, or advanced BI dashboards.
    - The recommended seven-day reminder.

    The webhook contains an inbound text-processing path and a separate WhatsApp AI engine, but that is not the same as a confirmed full customer-service inbox with conversation assignment, search, retention, and staff workflow. It should not be represented as part of the baseline without approval.

    ## 11. Recommendations and Conclusion

    The existing implementation provides a useful foundation: a web enquiry can become a CRM lead, enroll in the enabled web-form sequence, send approved template messages, schedule later steps, record message outcomes, and stop for key sales or consent states.

    Before Part 2, the team should:

    1. Resolve whether the 72-hour step is relative to the original enquiry or to the preceding step.
    2. Confirm Meta template approval, language codes, consent capture, and the agency's marketing/utility classification for each template.
    3. Decide whether to add an explicit customer-last-inbound timestamp and 24-hour eligibility check.
    4. Add explicit `PAUSED`, `INELIGIBLE`, and `MANUALLY_REMOVED` semantics if those states are required.
    5. Harden runner delivery with a durable outbox/idempotency design so a crash between claiming and sending cannot lose a step.
    6. Add status-history timestamps if accurate historical delivery and read-rate reporting is required.
    7. Define human handoff behavior when a customer replies and confirm whether the separate AI functionality is in scope.
    8. Add the seven-day reminder only as an approved extension to the current three-step baseline.

    This guide reflects the project files inspected for Part 1 and should be revisited when the schema, Meta account configuration, or SRS decisions change.

    ### Official Meta references

    - [WhatsApp Business Platform overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview)
    - [Cloud API vs. On-Premises API](https://developers.facebook.com/docs/whatsapp/cloud-vs-onprem/)
    - [WhatsApp Business Account message templates](https://developers.facebook.com/docs/graph-api/reference/whats-app-business-account/message_templates)
    - [WhatsApp Business Policy](https://business.whatsapp.com/policy)
