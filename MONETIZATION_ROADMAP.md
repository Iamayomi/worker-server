# Worker Marketplace — Product, Pricing & Monetization Roadmap

**Status:** Active
**Last updated:** September 2026
**Pricing model:** Employers/companies pay. Talent is free forever.

---

## Current State — What's Built

### Billing backbone (COMPLETE, hardened Sept 2026)

| Component | Status | Location |
|-----------|--------|----------|
| Subscription/Invoice entities + migrations | Done | `infrastructure/database/billing/`, `migrations/048-049`, `058` (free default, unique invoice `tx_ref`, dropped unused `subscription_invoices`) |
| Billing use cases (get, checkout, verify, cancel, resume, invoices, usage, webhook, trial, plans) | Done | `domain/billing/use-cases/` (10 use cases, all exported via `BillingModule`) |
| Flutterwave service + webhook verification | Done | `infrastructure/flutterwave/` (`verif-hash` direct match + HMAC fallback, remote cancel) |
| Idempotent webhook (receipts ledger, amount/currency guard, lifecycle events) | Done | `domain/billing/use-cases/handle-webhook.usecase.ts`, `webhook_receipts` (`055`) |
| Trial activation on client register + 6h downgrade scheduler | Done | `activate-trial.usecase.ts`, `infrastructure/queue/processors/trial-downgrade.processor.ts`, `infrastructure/queue/schedulers/trial-downgrade.scheduler.ts` |
| PlanGuardService (`requirePlan`, `hasPlan`, `getEntitlement`) | Done | `infrastructure/billing/plan-guard.service.ts` |
| Plan limits (Free / Starter / Pro / Enterprise, single source) | Done | `domain/billing/plan-limits.ts` (duplicate `plan-policy.ts` removed) |
| Price book (single NGN price; Flutterwave converts at checkout) | Done | `domain/billing/plan-pricing.ts`, `infrastructure/flutterwave/` |
| Billing controller (plans, subscription, checkout, verify, cancel, resume, invoices, usage, webhook) | Done | `presentation/billing/billing.controller.ts` |

### Feature gating (COMPLETE for boolean flags)

| Feature | Gated to | Gate location |
|---------|----------|---------------|
| Google Meet video interviews | Pro+ | `domain/interview/use-cases/schedule-interview.usecase.ts` |
| Google Calendar sync | Pro+ | `domain/google-calendar/use-cases/connect-google-calendar.usecase.ts` |
| Talent search | Pro+ | `domain/talent-profile/use-cases/search-talents.usecase.ts` |
| Gmail inbox | Enterprise | `domain/gmail/use-cases/*` (gated via `requirePlan`) |

### Enforcement notes

- `maxActiveJobs` / `maxRecruiterSeats` are enforced in the job create/update and invite use cases (see Phase 1).
- `allowsBoost` / `allowsJobAlertDistribution` gate real endpoints (Phase 1/3); there is no credit ledger yet — one-off
  add-ons are deferred (Phase 4).

---

## Pricing (NGN, 4 Plans)

Billing is **NGN-only**. Flutterwave's checkout charges the customer's card in its own currency and converts the NGN
amount at Flutterwave's rate (settled to you in NGN), so international customers are handled without a separate USD
price book or rate fetching.

| Tier | NGN | Jobs | Seats | Google integrations |
|------|-----|------|-------|---------------------|
| **Free** | ₦0 | 2 | 1 | — |
| **Starter** | ₦7,000/mo (₦58,800/yr) | 4 | 2 | — |
| **Pro** | ₦25,000/mo (₦210,000/yr) | 10 | 5 | Meet + Calendar |
| **Enterprise** | ₦50,000/mo (₦420,000/yr) | Unlimited | Unlimited | Meet + Calendar + Gmail |

Yearly = 30% off. Prices live in `domain/billing/plan-pricing.ts`; limits in `domain/billing/plan-limits.ts`.
See `FLUTTERWAVE_PLANS.md` for Flutterwave dashboard setup (create one NGN plan set).

> **Why 3 paid plans:** choice paralysis is real — a single-purchaser SMB sees exactly Starter → Pro → Enterprise.
> A dedicated Growth tier split the difference between Starter and Pro without adding a distinct feature; its closest
> feature (boost) already lives on Pro. Revisit a Growth tier only if Starter → Pro conversion data shows the jump is blocking.

---

## Prioritized Roadmap

### Phase 1 — Enforce quota limits (DONE Sept 2026)

Quotas are now enforced at the use-case level; the roadmap items below shipped with adjustments:

| Task | Description | Status |
|------|-------------|--------|
| 1.1 | `maxActiveJobs` checked on publish paths: `CreateJobUseCase` blocks immediate-`PUBLISHED` creates at limit; `UpdateJobUseCase` blocks any transition to `PUBLISHED` (closes the DRAFT→PUBLISHED bypass). Draft creation is always allowed. Refined vs original plan (which blocked all creates). | Done |
| 1.2 | `maxRecruiterSeats` checked in both `InviteTeamMemberUseCase` and `InviteUserUseCase` (were already enforced — verified, no change needed). | Done (pre-existing) |
| 1.3 | `allowsBoost` now gates a real feature: `POST /jobs/:id/boost` (Pro+, 30-day pin, boosted jobs sort first in public search) + `DELETE /jobs/:id/boost` (owner unboost, no gate); boost cleared on job close. Migration `059_job_boost.sql` (`is_boosted`, `boosted_until`). `allowsJobAlertDistribution` was already gated in `DistributeJobAlertUseCase` (Pro+). | Done |
| 1.4 | ~~Add `GET /billing/usage` endpoint~~ — **Done:** `GetBillingUsageUseCase` returns job/seat usage vs limits (web progress bars shipped in Phase 5). | Done |

**Deliverable:** Free-tier users hit real limits. Pro/Enterprise feel the value of higher quotas. ✅

---

### Phase 2 — Gmail inbox integration (DONE Sept 2026)

The backend module already existed but the **web client was calling routes the server never served** — fixed by contract alignment, not a rebuild:

| Task | Description | Status |
|------|-------------|--------|
| 2.0 | **Route alignment:** server `GmailController` was `@Controller("gmail")` → `/gmail/*`, but web calls `/google-gmail/*` (calendar convention). Changed to `@Controller("google-gmail")`. `listMessages` now accepts `query` alias alongside `q`. | Done |
| 2.1 | `GoogleGmailService` + token storage — pre-existing (`infrastructure/google-gmail/`). | Done (pre-existing) |
| 2.2 | `domain/gmail/` use cases (connect, callback, status, disconnect, list/get messages, labels) — pre-existing, Enterprise-gated via `requirePlan`. | Done (pre-existing) |
| 2.3 | `presentation/gmail/gmail.controller.ts` — pre-existing; route fixed (2.0). Status/disconnect intentionally ungated so the UI can render connect prompts. | Done |
| 2.4 | `GmailModule` registered in `DomainModule` — pre-existing. | Done (pre-existing) |
| 2.5 | Gmail OAuth config (`GOOGLE_GMAIL_*`, scopes) — pre-existing in `configuration.factory.ts`. | Done (pre-existing) |
| 2.6 | **Web:** extended `GmailMessageSummary` / `GoogleGmailMessagesResult` with optional server fields; new `GoogleGmailCard` in settings (Enterprise gate, connect/disconnect, inbox link); settings page handles `?gmail=connected|error` callback notices. Inbox view (`gmail-inbox-view`) was already complete. | Done |

**Deliverable:** Enterprise employers can connect Gmail and read candidate emails in-app. ✅ (Requires real Google OAuth credentials + `FLW`-style env config to work end-to-end.)

---

### Phase 3 — Enhanced employer talent-search (DONE Sept 2026)

| Task | Description | Status |
|------|-------------|--------|
| 3.1 | Advanced filters in `SearchTalentsUseCase`: salary-range overlap (`minSalary`/`maxSalary`), `availableBefore`, `openToWorkOnly`, `verifiedOnly` (email-verified join), sort `newest`/`experience`/`recently_active`. New profile columns via `060_talent_search_fields.sql` (salary_min/max/currency, availability_date, open_to_work, last_active_at; backfilled from created_at). Talent edits them via `PATCH /talent-profiles/me`; `last_active_at` refreshes on password + Google login. | Done |
| 3.2 | Employer detail view: `GET /talent-profiles/:id` returns full profile to owners, staff and Pro+; everyone else (incl. anonymous) gets a redacted preview (`phone`/`resumeUrl` withheld, `redacted: true`). Web shows the preview with an upgrade prompt. | Done (adjusted: contact-level redaction instead of section-level) |
| 3.3 | `ReachOutUseCase` (Pro+): `POST /talent-profiles/:id/outreach` with templated fields (roleTitle, message ≤2000, salary range, work preference). Monthly Redis limit (Pro 50, Enterprise ∞), self-outreach + non-public guards, in-app `OUTREACH` notification to talent. New plan flags `allowsTalentOutreach` / `maxMonthlyOutreach`. | Done |
| 3.4 | `TalentSavedSearches`: `talent_saved_searches` table (`062`), CRUD + run endpoints (`/talent-profiles/searches*`, max 20/user), `SavedSearchMatcherService` notifies (TALENT category, skills overlap, ≤50/profile) fire-and-forget from profile update + registration-complete paths. | Done |
| 3.5 | `GET /talent-profiles/search-analytics` (Enterprise): profiles viewed 7d/30d + chart (from `PROFILE_VIEW` actor events), outreach sent this month vs quota, saved-search count. Response rate omitted — no reply mechanism yet. | Done (adjusted) |

**Deliverable:** Employers get a real headhunting tool. ✅ Web: `/talent-search` page (filters, detail + redaction notice, outreach dialog, saved searches, Enterprise analytics card), outreach quota on billing page, new fields in talent edit input.

---

### Phase 4 — Credit-based add-ons (DEFERRED)

Planned one-off purchases on top of subscription tiers. This is intentionally
not implemented yet; the startup launch will focus on the core Free, Starter,
Pro and Enterprise subscriptions first.

| Add-on | Planned price | Status |
|--------|---------------|--------|
| Boosted job listing | ₦5,000 each | Deferred |
| Featured company profile | ₦10,000/mo | Deferred |
| Job alert blast | ₦3,000 per blast | Deferred |
| Talent market report | ₦15,000 per report | Deferred |

**Decision:** Revisit after subscription demand and employer usage patterns are
validated. No credit ledger, one-time checkout, or credit deductions are active
in the current product.

---

### Phase 5 — Analytics & retention (IMPLEMENTED Sept 2026)

| Task | Description | Effort |
|------|-------------|--------|
| 5.1 | Client hiring funnel analytics (`GET /analytics/client`) with views, applications, hires, application rate, time-to-hire, cost-per-hire, ratings; web dashboard at `/analytics`. | Done |
| 5.2 | Weekly digest email via BullMQ scheduler (`0 8 * * 1`), opt-in preferences, talent/client metrics, Resend delivery. | Done |
| 5.3 | Billing usage endpoint plus web progress bars and >=80% amber warnings for active jobs and recruiter seats. | Done |
| 5.4 | Payment-failed and subscription-expired email + in-app notifications are active; daily BullMQ renewal reminder job emails active subscriptions due within 3 days. | Done |

**Deliverable:** Retention hooks. Employers see ongoing value and get nudged before churning.

---

### Phase 6 — Referral revenue-share (IMPLEMENTED Sept 2026)

Referral attribution already exists at employer signup. Successful first subscription
payments now award 10% commission and mark the referral completed.

| Task | Description | Effort |
|------|-------------|--------|
| 6.1 | Referral tracking: attribute new employer sign-ups to referrer. | Done (pre-existing) |
| 6.2 | Revenue-share: award 10% of the first verified subscription payment, once per referral. | Done |
| 6.3 | Referral dashboard shows referred companies and earned commission. Payout workflow remains deferred until a payout provider/process is selected. | Partial |

---

## Do NOT Build Yet

| Feature | Why not now |
|---------|-------------|
| SMS notifications | Low willingness to pay; cheap apps cover it |
| Public API access | Too few buyers early |
| White-label | Enterprise-only, negotiate case-by-case |
| Skill assessments | Huge build, hard to monetize early |
| AI/LLM matching | No OpenAI integration; rule-based SQL scoring works for now. Only justified once paying customers exist |

---

## Summary — Priority Order

| Priority | Phase | What | Revenue impact |
|----------|-------|------|----------------|
| **P0** | 1 | Enforce quota limits | Stops free-tier abuse; makes limits real |
| **P0** | 2 | Gmail inbox (Enterprise) | Unlocks Enterprise-tier value |
| **P1** | 3 | Enhanced talent search + outreach | Biggest upgrade driver for Pro/Enterprise |
| **P2** | 4 | Credit-based add-ons | Deferred until subscription demand is validated |
| **P2** | 5 | Analytics & retention | Reduces churn, increases LTV |
| **P2** | 6 | Referral revenue-share | Growth flywheel (later) |
