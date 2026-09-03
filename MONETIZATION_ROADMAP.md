# Worker Marketplace — Product, Pricing & Monetization Roadmap

**Status:** Active
**Last updated:** September 2026
**Pricing model:** Employers/companies pay. Talent is free forever.

---

## Current State — What's Built

### Billing backbone (COMPLETE)

| Component | Status | Location |
|-----------|--------|----------|
| Subscription/Invoice entities + migrations | Done | `infrastructure/database/billing/`, `migrations/048-049` |
| Billing use cases (get, checkout, cancel, invoices, webhook) | Done | `domain/billing/use-cases/` |
| Flutterwave service + webhook verification | Done | `infrastructure/flutterwave/` |
| PlanGuardService (`requirePlan`, `hasPlan`, `getEntitlement`) | Done | `infrastructure/billing/plan-guard.service.ts` |
| Plan limits (Free / Pro / Enterprise) | Done | `domain/billing/plan-limits.ts` |
| Billing controller (GET/POST endpoints) | Done | `presentation/billing/billing.controller.ts` |

### Feature gating (COMPLETE for boolean flags)

| Feature | Gated to | Gate location |
|---------|----------|---------------|
| Google Meet video interviews | Pro+ | `domain/interview/use-cases/schedule-interview.usecase.ts` |
| Google Calendar sync | Pro+ | `domain/google-calendar/use-cases/connect-google-calendar.usecase.ts` |
| Talent search | Pro+ | `domain/talent-profile/use-cases/search-talents.usecase.ts` |
| Gmail inbox | Enterprise | `plan-limits.ts` flag only — **no integration built** |

### Not enforced at runtime

- **Job posting count** (`maxActiveJobs`) — flag exists but no middleware blocks creation when at limit.
- **Recruiter seat count** (`maxRecruiterSeats`) — same: flag defined, no enforcement.
- **Boost / job alert distribution** — `allowsBoost` / `allowsJobAlertDistribution` flags exist, no credit system.

---

## Pricing (Locked — 3 Tiers)

| Tier | Price | Jobs | Recruiter Seats | Google integrations |
|------|-------|------|-----------------|---------------------|
| **Free** | ₦0 | 2 | 1 | — |
| **Pro** | ₦25,000/mo (₦250,000/yr) | 10 | 5 | Meet + Calendar |
| **Enterprise** | ₦75,000/mo (₦750,000/yr) | Unlimited | Unlimited | Meet + Calendar + Gmail |

Yearly = 2 months free. See `FLUTTERWAVE_PLANS.md` for Flutterwave dashboard setup.

---

## Prioritized Roadmap

### Phase 1 — Enforce quota limits (days 1–3)

The plan guard handles boolean feature flags, but **quota limits are not enforced**. An employer on Free can post unlimited jobs today.

| Task | Description | Effort |
|------|-------------|--------|
| 1.1 | Add `PlanQuotaGuard` middleware or use-case-level check: before creating a job, verify `activeJobCount < maxActiveJobs`. Return upgrade message when at limit. | 0.5 day |
| 1.2 | Add `RecruiterQuotaGuard`: before inviting a new recruiter seat, verify `currentSeats < maxRecruiterSeats`. | 0.5 day |
| 1.3 | Wire `allowsBoost` and `allowsJobAlertDistribution` into existing use cases (boost job, distribute alert). Currently the flags exist but aren't checked. | 0.5 day |
| 1.4 | Add `GET /billing/usage` endpoint: return current usage against limits (active jobs, recruiter seats) so the frontend can show progress bars. | 0.5 day |

**Deliverable:** Free-tier users hit real limits. Pro/Enterprise feel the value of higher quotas.

---

### Phase 2 — Gmail inbox integration (days 4–8)

Gmail is the Enterprise-only differentiator. The `allowsGmailInbox` flag exists but there is **zero Gmail integration** on the backend.

| Task | Description | Effort |
|------|-------------|--------|
| 2.1 | Build `GoogleGmailService`: OAuth2 flow (reuses existing Google Calendar OAuth pattern), token storage via `EncryptionUtil`, Gmail API wrapper (`users.messages.list`, `users.messages.get`, `users.labels.list`). | 2 days |
| 2.2 | Build `domain/gmail/` module: use cases — `connect-google-gmail`, `callback-google-gmail`, `get-gmail-status`, `disconnect-google-gmail`, `list-gmail-messages`, `get-gmail-message`. | 2 days |
| 2.3 | Build `presentation/gmail/gmail.controller.ts`: endpoints for OAuth flow, status, message list, message detail. All gated behind `PlanType.ENTERPRISE` via `requirePlan`. | 0.5 day |
| 2.4 | Register `GmailModule` in `DomainModule`. Add Gmail OAuth scopes to Google Calendar service or create separate OAuth client. | 0.5 day |
| 2.5 | Add `GOOGLE_GMAIL_CLIENT_ID`, `GOOGLE_GMAIL_CLIENT_SECRET` to config (or share Calendar OAuth credentials if same Google Cloud project). | 0.5 day |

**Deliverable:** Enterprise employers can connect Gmail and read candidate emails in-app.

---

### Phase 3 — Enhanced employer talent-search (days 9–14)

Basic talent search exists (Pro-gated). The missing revenue feature is a **premium headhunting experience** — this is what makes employers upgrade.

| Task | Description | Effort |
|------|-------------|--------|
| 3.1 | Add advanced filters to `SearchTalentsUseCase`: salary range, availability date, portfolio URL, verified-only toggle, sort by relevance/experience/rating. | 1 day |
| 3.2 | Build `TalentProfileDetailView`: enrich the profile read endpoint for employers — show full work history, skill endorsements, response rate, last active, "open to work" status. Free users see a redacted preview; Pro+ sees full. | 1 day |
| 3.3 | Build `ReachOutUseCase` (Pro+): employers can send a structured "interest" message to talent (not free-form chat — templated: role, salary range, remote/onsite). Rate-limited: Pro gets 50/mo, Enterprise unlimited. Add `allowsTalentOutreach` flag + `maxMonthlyOutreach` to `PlanLimits`. | 1.5 days |
| 3.4 | Add `TalentSearchSavedSearches`: employers can save search criteria and get notified when matching talent joins. Pro+ only. | 1 day |
| 3.5 | Add `TalentSearchAnalytics`: how many profiles viewed, outreach sent, response rate. Enterprise only. | 0.5 day |

**Deliverable:** Employers get a real headhunting tool. Pro feels worth ₦25k; Enterprise feels worth ₦75k.

---

### Phase 4 — Credit-based add-ons (days 15–18)

One-off purchases on top of subscription tiers.

| Add-on | Price | Implementation |
|--------|-------|----------------|
| Boosted job listing | ₦5,000 each | `credits` table, deduct on boost, `allowsBoost` flag gates eligibility |
| Featured company profile | ₦10,000/mo | Boolean flag on client profile, shown in search results |
| Job alert blast | ₦3,000 per blast | `allowsJobAlertDistribution` + credit deduction |
| Talent market report | ₦15,000 per report | Gated content endpoint, gated by credit |

| Task | Description | Effort |
|------|-------------|--------|
| 4.1 | Create `credits` table: `user_id`, `credit_type`, `amount`, `balance`, `created_at`. Migration + entity + repository. | 0.5 day |
| 4.2 | Build `CreditService`: `deductCredits()`, `addCredits()`, `getBalance()`. | 0.5 day |
| 4.3 | Wire boost, job alert blast, featured profile to credit checks. | 1 day |
| 4.4 | Build `POST /billing/credits/purchase` endpoint: initialize Flutterwave one-time payment, webhook credits the balance. | 1 day |
| 4.5 | Show credit balance in `GET /billing` response. | 0.5 day |

**Deliverable:** Revenue beyond subscriptions. Employers buy credits for specific actions.

---

### Phase 5 — Analytics & retention (days 19–22)

| Task | Description | Effort |
|------|-------------|--------|
| 5.1 | Upgrade analytics module: client-side hiring funnel (views → applications → interviews → hires). Pro+ only. | 1 day |
| 5.2 | Weekly digest email: talent activity on your jobs, new matching talent. Automated via BullMQ scheduled job. | 1 day |
| 5.3 | Plan usage alerts: notify employer when approaching quota limits (e.g. 80% of job postings used). | 0.5 day |
| 5.4 | Subscription renewal reminders: email 3 days before renewal, 1 day after failed payment. | 0.5 day |

**Deliverable:** Retention hooks. Employers see ongoing value and get nudged before churning.

---

### Phase 6 — Referral revenue-share (later)

The referral module has a `commission: 0` field. Wire it up once there are paying customers.

| Task | Description | Effort |
|------|-------------|--------|
| 6.1 | Referral tracking: attribute new employer sign-ups to referrer. | 1 day |
| 6.2 | Revenue-share: 10% of first-year revenue for each referred paying company. Credit as balance or payout. | 1.5 days |
| 6.3 | Referral dashboard: show referred companies, revenue earned, payout history. | 1 day |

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
| **P1** | 4 | Credit-based add-ons | Revenue beyond subscriptions |
| **P2** | 5 | Analytics & retention | Reduces churn, increases LTV |
| **P2** | 6 | Referral revenue-share | Growth flywheel (later) |
