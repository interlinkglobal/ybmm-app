# YBMM Student App — Production Ready Vision

This document outlines the production-ready vision of the **YBMM Student App** (student services and SRC) application. It captures the full technical specification across a 3-year build and tracks the current readiness state.

---

## 1. Architecture Overview

**Stack**

- **Frontend:** TanStack Start v1 (React 19, Vite 7), TypeScript strict mode
- **Styling:** Tailwind v4 with semantic OKLCH design tokens; mobile-first responsive
- **Backend:** Lovable Cloud (Postgres + Auth + Storage + Edge runtime)
- **Server logic:** `createServerFn` for app-internal RPC; `/api/public/*` routes for webhooks & cron
- **Auth:** Supabase Auth with email/password + Google OAuth + SSO (SAML) for staff
- **Hosting:** Cloudflare Workers edge runtime via Nitro
- **Observability:** Sentry-compatible error reporting, structured server logs

**Security**

- Row-Level Security on every public-schema table
- `user_roles` table + `has_role()` security definer (never roles on profiles)
- Service-role key only inside server handlers, never module scope
- All webhook endpoints verify HMAC signatures with `timingSafeEqual`
- Zod input validation with strict length/format bounds on every server boundary
- 2FA enforced for SRC officers and admin roles

---

## 2. Feature Matrix

### 🟢 Public Facing (Phase 1)

- ✅ **Student-to-SRC tickets** — Anonymous report/suggestion flow with generated references
- ✅ **Event calendar** — SRC events, lectures, seminars
- ✅ **Lost & Found board** — Public submission with Zod-validated contact + length limits
- ✅ **SRC announcements** — Pinned & dated news feed
- ✅ **SRC member directory** — Portfolio holders with contact info
- ❌ **Campus emergency contacts widget** — Always-on safety bar with SAPS, campus security, clinic
- ❌ **Facility booking** — Study rooms / sports halls with availability slots
- ❌ **Push notifications** — Web Push API + service worker for announcements
- ❌ **Multilingual support** — English / isiXhosa / Afrikaans via i18next

### 🟡 Student Account (Phase 2)

- ❌ **Student authentication** — Student number + email OTP, Google OAuth fallback
- ❌ **Personalised dashboard** — Timetable, fees snapshot, residence status
- ❌ **Timetable integration** — ICS feed import from ITS; per-week and per-day views
- ❌ **Academic calendar sync** — Personal Google/Apple calendar export
- ❌ **Fee statement viewer** — Read-only ITS integration with PDF export
- ❌ **NSFAS status tracker** — Live disbursement state via NSFAS API
- ❌ **Residence management** — Room allocation, maintenance ticketing
- ❌ **Library integration** — Loan status, renewals, fines
- ❌ **Past papers vault** — Tagged by module, year, semester; signed-URL downloads
- ❌ **Cafeteria menus** — Daily menu + dietary tags

### 🟠 SRC Governance (Phase 2/3)

- ❌ **Petitions** — Create, sign (auth-gated, one-per-student), threshold notifications
- ❌ **Council minutes archive** — Public PDFs with full-text search
- ❌ **SRC elections** — Cryptographically auditable voting (one ballot per verified student)
- ✅ **Issue reporting** — Public prototype tickets with safe non-identifying reads and demo admin review
- ❌ **Town hall live-stream** — Embedded with moderated chat
- ❌ **Budget transparency dashboard** — Real-time expenditure vs allocation

### 🔴 Restricted Departmental (Phase 3)

- ❌ **Health & wellness booking** — Counselling appointments with end-to-end encrypted notes
- ❌ **Disciplinary case portal** — Student-side case status, document upload
- ❌ **Bursary applications** — Multi-step wizard, document vault, decision audit log
- ❌ **Faculty messaging** — Threaded inbox with lecturers, read receipts disabled by default
- ❌ **Career portal** — Internships, vacancies, alumni network
- ❌ **Internal SRC ops** — Task board, agenda builder, attendance register
- ❌ **Analytics & BI** — Cohort dashboards, retention, sentiment from feedback
- ❌ **IoT campus signals** — Library occupancy, parking, shuttle ETA via MQTT bridge

---

## 3. Data Model (Production Target)

Every public-schema table follows this contract:

```sql
CREATE TABLE public.<name>(...);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.<name> TO authenticated;
GRANT ALL ON public.<name> TO service_role;
ALTER TABLE public.<name> ENABLE ROW LEVEL SECURITY;
CREATE POLICY ...;
```

Core entities: `profiles`, `user_roles`, `announcements`, `events`, `buildings`, `lost_found_items`, `src_members`, `petitions`, `petition_signatures`, `ballots`, `ballot_votes`, `bookings`, `tickets`, `messages`, `attachments`, `audit_log`.

---

## 4. Non-Functional Requirements

- **Performance:** LCP < 2.5s on 3G, route preloading on intent, image lazy loading
- **Accessibility:** WCAG 2.2 AA, keyboard-first navigation, prefers-reduced-motion
- **SEO:** Per-route `head()` metadata, JSON-LD for events, sitemap.xml, robots.txt
- **Offline:** Service worker cache for announcements, timetable, tickets
- **Resilience:** All server functions idempotent; webhook replays signature-checked
- **Compliance:** POPIA-aligned consent flow, data export & deletion endpoints

---

## 5. Delivery Phases

| Phase | Year | Focus |
|-------|------|-------|
| 1 | Y1 | Public campus life, tickets, governance feed |
| 2 | Y2 | Auth, ITS/NSFAS integration, accommodation, wellness |
| 3 | Y3 | Full departmental integration, analytics, SSO, IoT |