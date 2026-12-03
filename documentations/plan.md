# YBMM Student App production implementation plan

## 1. Authority and scope

This file is the source of truth for production scope, implementation, and acceptance. It translates the YBMM Student App Requirements PDF into delivery criteria. Update this file in a reviewed change before altering scope or adopting an optional feature. Track delivery issues and pull requests against the sections below. The repository README describes a broader historical roadmap. Use this plan for production decisions.

Ship two installable, mobile-first, black-and-white PWAs from the same codebase. Alice and London use separate Vercel deployments and dashboards backed by the shared YBMM Supabase project. Campus records, document access, and admin memberships are scoped in Postgres. A fresh deployment starts with empty content tables. Admins publish campus content through the dashboard, and students generate tickets and Lost and Found posts through their own pages. Static navigation, interface labels, and empty states are part of the application.

Student scope consists of seven pages. The admin dashboard and its sign-in flow are separate. Student follow-up is handled manually through Outlook. In-app messaging, public news feeds as standalone pages, campus maps, and additional student features are outside launch scope.

## 2. Student pages

| Page | Implementation | Acceptance |
| --- | --- | --- |
| Home | Render admin-managed landing content for the current campus. | A fresh installation shows an empty state. Admin changes appear on an open student page. |
| Tickets | Accept an issue, suggestion, or query. Show status for submissions the student is authorized to view. | Each type can be submitted. A persisted admin status change appears on the submitting student's side. Other students cannot read the ticket. |
| History | Render admin-managed organisation history. | Add, edit, and delete a history entry from the dashboard and observe each change on the student page. |
| Lost and Found | Let students post lost and found items and contact posters directly. Let admins remove inappropriate posts. | Students can publish both post types and see the supplied contact method. Moderation removes the post from the public list. Posting creates no ticket or routed admin notification. |
| Leadership | List SRC, Node Executive, and branch leaders from communities and student areas. Include name, role, area, and contact details. | An admin can maintain all four required fields, and students can identify and contact the right leader on a phone. |
| Documents | List admin-managed governing documents, such as the SGC, statute, and YBMM constitution. Offer open and download actions. | Published files open and download on mobile. Removing a document removes it from the list and revokes ordinary access to its stored file. |
| Programs | List campus events and programs maintained by admins. | An admin can publish, edit, or remove a program, and each change appears on an open student page. |

Use canonical routes for these pages. Reuse relevant components from the existing routes, retire surplus routes, remove them from navigation and sitemap, and redirect old URLs only where there is an equivalent destination. Give every page loading, empty, error, and retry states. Preserve keyboard navigation, visible focus, sufficient contrast, proper form labels, and readable layouts at narrow viewport widths.

## 3. Dashboard and write flows

- Require admin sign-in. Verify the campus admin role on protected server operations and database policies. Provide session expiry and sign-out. Provision and revoke admin accounts through an operator-controlled process, with named accounts and MFA as the proposed production default.
- Provide create, edit, and delete workflows for Home, History, Documents, Leadership, and Programs. Make successful saves visible immediately and surface validation or persistence failures without losing edits.
- Show all tickets for the deployment's campus. Persist status changes and record the actor, time, and previous and new values. Remove demo fixtures from runtime and base dashboard counts on stored data.
- Provide moderation for Lost and Found posts. Record the admin action and remove public access immediately. Do not add a moderation inbox for routine posts.
- Keep ticket handling inbound. The app records submissions and status changes. Admins handle correspondence manually in Outlook. No message composer, inbox, or automatic email integration is required.

### Ticket lifecycle

1. Validate the type and submission fields on the server. Save the ticket with its reference, initial status, and ownership proof in one operation.
2. Display confirmation after persistence succeeds. Prevent duplicate records when a retry follows an interrupted response.
3. Show the ticket in the campus admin dashboard. The proposed status labels are Received, In progress, and Resolved. Treat the exact transition rules and labels as product decisions.
4. Persist the admin update before broadcasting or refreshing student state. The student's authorized view shows the current status after reload or reconnection.
5. Make the agreed student email available to authorized admins for Outlook follow-up. Keep it out of public listings, logs, and realtime payloads.

## 4. Decisions and optional features

| Decision | Proposed production baseline | When to settle |
| --- | --- | --- |
| Student ticket ownership | Student email verification through Supabase Auth. The student explicitly confirms one campus after email verification. Tickets bind to the account ID and its campus. Students can use the same verified email on another device. | Approved |
| Outlook address | Store the verified email privately with each ticket for campus admin follow-up. The deployment supplies campus context. | Retention policy before launch |
| Lost and Found contact and ownership | Show one poster-supplied contact method with explicit disclosure. Verified posters can mark their own post as returned. Admins can remove inappropriate posts. Include item-name search and where/when details. | Retention policy before launch |
| Status model | Display Received, In progress, and Resolved. Admins can reopen tickets. Legacy assigned tickets display as In progress. Record status changes in the audit table. | Implemented |
| Campus operations | Confirm domain names, campus administrators, environment owners, content owners, and privacy and retention decisions. | Before production provisioning and data handling sign-off |

Ticket categories, student names, photos, and the urgent Home banner are outside the current baseline. The board uses item type, name, details and a public contact method.

## 5. Architecture, data, and access

Reuse React, TanStack Start, Vite, and Supabase where they fit. Keep one source tree. Use the shared YBMM production Supabase project, with separate campus deployment configuration. Scope each row and verified admin membership to a campus and enforce the scope in RLS and privileged functions. The deployment supplies the campus context. A request can select a campus but cannot acquire that campus’s admin membership or another person’s tickets. Use an isolated Supabase project for staging.

| Data | Public or student access | Campus admin access |
| --- | --- | --- |
| Home, history, leadership, documents, programs | Read published entries only | Manage campus entries |
| Tickets and status history | Submit through a validated endpoint. Read permitted status fields through verified ownership. | Read campus submissions and persist status changes |
| Lost and Found | Read active public posts and submit through a validated endpoint | Remove inappropriate posts |
| Roles, audit, and operational records | No access | Least-privilege access according to operational responsibilities |

- Implement deny-by-default database grants and row-level security. Enforce role and ownership checks where data is accessed. Keep privileged keys server-side and apply the same rules to storage and realtime delivery.
- Use versioned SQL migrations, constraints for required fields and valid states, and regenerate database types. Reconcile the existing Drizzle and Supabase migration paths so the release pipeline has one authoritative schema deployment sequence.
- Store public document metadata separately from PDF bytes. The campus database validates the PDF header and 3 MiB size limit. Metadata and bytes are saved in a single transaction. Deleting metadata cascades to the file. The document route serves inline and download responses with no-store and no-sniff headers.
- Validate and escape user input. Rate-limit public submissions and tracking attempts, protect authenticated writes against cross-site requests, and keep personal data out of telemetry. Define retention and deletion workflows for tickets, contacts, posts, uploads, and backups with the relevant owners.
- After a successful write, refresh the affected student and dashboard views through server-authorized realtime notifications and scoped query invalidation. Public content may use campus-scoped change signals. Refresh private ticket queries every three seconds while the page is active, using the same database access policies as after reload. Managed content and Lost and Found use campus-scoped Supabase Realtime invalidations with polling as a fallback. Broadcasts contain no row data. Refetch after reconnect, and measure healthy-session update latency in staging.
- Add a manifest, icons, and service worker for each campus origin. Scope caches to that origin. Cache the static app shell and safe assets. Keep admin pages, ticket responses, and authenticated data out of service worker caches. Verify install and launch on supported Android and iOS browsers. Offline submissions are outside launch scope.

## 6. Delivery sequence

| Milestone | Work and dependencies | Exit evidence |
| --- | --- | --- |
| 1. Baseline and decisions | Inventory routes, migrations, data, and existing deployment ownership. Agree the decisions needed for ticket privacy, follow-up, and identity. Run the existing Bun tests, lint, typecheck, and production build. | Baseline results, route migration map, and agreed data and access design |
| 2. Campus and security foundations | Create isolated staging environments, configure Auth and roles, add the approved schema and policies, and implement validated server operations. For any existing deployment, establish whether the anonymous ticket policy is live and remove public ticket access in coordination with the replacement student flow. | Migration rehearsal, access test results, and separate deployment configurations |
| 3. Tickets and dashboard | Implement submission, ownership, admin listing, persisted statuses, realtime or approved refresh, and the agreed Outlook address workflow. Remove runtime demo data. | End-to-end ticket scenarios for all three types, unauthorized-access checks, and status persistence across reloads |
| 4. Content and moderation | Implement admin CRUD and the five content pages, document storage, and direct-contact Lost and Found with moderation. Remove seeded content from fresh installations and retire surplus routes. | Empty-state and publish/edit/delete checks for each content type, plus document and moderation checks |
| 5. PWA and release qualification | Complete installability, accessibility, supported-device checks, monitoring, and staging verification against both campus configurations. Rehearse backup, restoration, and migration handling. | Signed-off staging results, release checklist, and recovery rehearsal |
| 6. Production rollout | Deploy the same approved build to Alice and London using separate configuration. Apply and verify migrations per campus, provision admins, smoke-test each campus, and verify isolation before handing over. | Release revision recorded for both campuses, campus owner sign-off, and operational handover |

Existing records need a deliberate migration decision. Inventory and back up before cutover. Import only approved records into the correct campus. Historical tickets without reliable ownership stay visible only to authorized admins until a safe ownership process is agreed. Preserve reference numbers for retained tickets. Do not delete legacy data as part of removing sample seeds from fresh environments. Ensure rollback restores application availability without re-enabling anonymous ticket reads.

## 7. Release acceptance and operations

- **Functional.** Test all seven student pages and dashboard permissions. Verify each content type through create, read, update, and delete. Verify document opening and downloading, both Lost and Found post types, moderation, ticket creation, and the Outlook handoff using synthetic data.
- **Privacy and isolation.** Test unauthenticated users, students viewing their own and another ticket, Alice admins, and London admins. Verify database policies, server operations, file access, and realtime subscriptions. An attempted cross-campus read or write must fail. Check that no public response contains private ticket details.
- **Resilience.** Test duplicate submission retries, lost connections, rejected uploads, concurrent dashboard edits, reconnect after an update, expired admin sessions, and service worker upgrades. Verify users receive actionable error states.
- **Build and PWA.** CI installs from the lockfile and runs lint, typecheck, Bun tests, the production build, and integration checks against isolated test data. Verify install and launch on agreed browsers, touch and keyboard navigation, and behavior when offline.
- **Operations.** Record campus URLs, release commit, applied migration versions, environment and admin owners, monitoring and escalation contacts, backup schedule, and restore steps. Monitor availability, submission failures, publication delays, and auth errors without logging ticket contents. Confirm the ability to restore campus-scoped records from a shared backup and document how to roll back an application deploy.
- **Completion.** Both campuses pass the same acceptance checks using campus-scoped data and memberships. Fresh deployments have empty content and no demo tickets. Campus owners confirm dashboard access, moderation ownership, and Outlook follow-up. Record any deferred optional features in this file.
