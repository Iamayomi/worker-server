# Flutterwave Plans Setup

## Pricing Model (Startup — 3 Tiers)

**Employers/companies pay. Talent is free forever.**

Talent is the supply that attracts employers — charging them kills signups and marketplace liquidity. This model focuses all revenue on the companies doing the hiring.

| Plan | Price | Who it's for | Google integrations |
|------|-------|--------------|---------------------|
| Free | ₦0 | Trying it out / small teams | — |
| Pro | ₦25,000/mo | Growing teams hiring regularly | **Google Meet interviews + Calendar sync** |
| Enterprise | ₦75,000/mo | High-volume enterprise hiring | **Meet + Calendar + Gmail inbox** |

Yearly = 2 months free.

> **Why this works:** Google Meet, Calendar sync, and the Gmail inbox are already built and are high-value, differentiated recruiter features. They carry real API quota/cost, so they sit at the paid tiers where they justify the higher price — while job posting limits scale with the plan too.

---

## Creating Plans on Flutterwave Dashboard

### Step 1: Log in to Flutterwave Dashboard

Go to https://dashboard.flutterwave.com and log in.

### Step 2: Create Subscription Plans

Navigate to **Products > Plans** and click **Create Plan**.

> The **Free** plan is handled in your app (no Flutterwave plan needed). Only create **Pro** and **Enterprise**, each in Monthly and Yearly.

---

### Plan: Pro (Monthly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Pro Monthly |
| **Plan Interval** | Monthly |
| **Amount** | 25,000 |
| **Currency** | NGN |
| **Plan Description** | 10 active jobs, Google Meet video interviews, calendar sync, boost, and job alerts |

Click **Create Plan**. Copy the **Plan ID** (e.g. `plan_pro_m`).

Set in `.env`:
```
FLW_PLAN_ID_PRO_MONTHLY=plan_pro_m
```

---

### Plan: Pro (Yearly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Pro Yearly |
| **Plan Interval** | Yearly |
| **Amount** | 250,000 |
| **Currency** | NGN |
| **Plan Description** | 10 active jobs, Google Meet video interviews, calendar sync, boost, and job alerts. Save 2 months free. |

Click **Create Plan**. Copy the **Plan ID** (e.g. `plan_pro_y`).

Set in `.env`:
```
FLW_PLAN_ID_PRO_YEARLY=plan_pro_y
```

---

### Plan: Enterprise (Monthly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Enterprise Monthly |
| **Plan Interval** | Monthly |
| **Amount** | 75,000 |
| **Currency** | NGN |
| **Plan Description** | Unlimited jobs, Google Meet, calendar sync, Gmail inbox, recruiters, priority support, and analytics |

Click **Create Plan**. Copy the **Plan ID** (e.g. `plan_ent_m`).

Set in `.env`:
```
FLW_PLAN_ID_ENTERPRISE_MONTHLY=plan_ent_m
```

---

### Plan: Enterprise (Yearly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Enterprise Yearly |
| **Plan Interval** | Yearly |
| **Amount** | 750,000 |
| **Currency** | NGN |
| **Plan Description** | Unlimited jobs, Google Meet, calendar sync, Gmail inbox, recruiters, priority support, and analytics. Save 2 months free. |

Click **Create Plan**. Copy the **Plan ID** (e.g. `plan_ent_y`).

Set in `.env`:
```
FLW_PLAN_ID_ENTERPRISE_YEARLY=plan_ent_y
```

---

### Step 3: Configure Webhook

In the Flutterwave Dashboard, go to **Settings > Webhooks**.

| Field | Value |
|-------|-------|
| **Webhook URL** | `https://sulfuryl-enlargedly-kurt.ngrok-free.dev/api/v1/billing/webhook` |
| **Events to subscribe to** | `charge.completed`, `subscription.created`, `subscription.updated`, `subscription.cancelled` |

For local development use the ngrok URL. For production, replace with your live domain.

> **Important:** Always verify webhook signatures using `FLW_SECRET_HASH` to ensure the payload is from Flutterwave.
> Flutterwave sends the secret hash in the `verif-hash` (aka `verify-hash`) header. The backend accepts a direct
> constant-time match against `FLW_SECRET_HASH`, with an HMAC-SHA256 fallback for senders that sign the raw JSON body.
>
> **Idempotency:** every processed webhook is recorded in `webhook_receipts` (unique `tx_ref` / `transaction_id`).
> Retried deliveries with an already-seen `tx_ref` or transaction id are acknowledged as duplicates without
> re-applying state changes. Handled events: `charge.completed` (verify + activate), `subscription.created` /
> `subscription.updated` (upsert + activate), `subscription.cancelled` (mark `CANCELED`), failed/cancelled charges
> (mark invoice `FAILED` and cancel the phantom `TRIALING` row so no paid entitlements leak).

---

### Step 4: Verify API Keys

Ensure these are set in `.env`:

```env
FLW_SECRET_KEY=FLWSECK_TEST-xxxxx          # Secret key from Flutterwave settings
FLW_PUBLIC_KEY=FLWPUBK_TEST-xxxxx          # Public key from Flutterwave settings
FLW_SECRET_HASH=xxxxx                       # Webhook secret hash
FLW_BASE_URL=https://api.flutterwave.com/v3
FLW_CURRENCY=NGN
FLW_WEBHOOK_URL=http://localhost:8080/api/v1/billing/webhook
FLW_PLAN_ID_PRO_MONTHLY=plan_pro_m          # From Step 2
FLW_PLAN_ID_PRO_YEARLY=plan_pro_y           # From Step 2
FLW_PLAN_ID_ENTERPRISE_MONTHLY=plan_ent_m   # From Step 2
FLW_PLAN_ID_ENTERPRISE_YEARLY=plan_ent_y    # From Step 2
```

---

### API Endpoints

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/v1/billing/plans` | GET | Public | List available plans (Free, Pro, Enterprise) with limits + prices |
| `/api/v1/billing/checkout` | POST | Bearer | Initialize a subscription checkout (body: `plan`, `interval`, `currency`) |
| `/api/v1/billing/verify?tx_ref=...` | GET | Bearer | Confirm a checkout after Flutterwave redirect (server-to-server verify, idempotent) |
| `/api/v1/billing/webhook` | POST | `verify-hash` / `verif-hash` | Flutterwave webhook handler (idempotent via `webhook_receipts`) |
| `/api/v1/billing` | GET | Bearer | Get current company subscription + effective plan + limits |
| `/api/v1/billing/usage` | GET | Bearer | Get current usage against plan quotas (jobs, seats) |
| `/api/v1/billing/cancel` | POST | Bearer | Cancel subscription at period end (also cancels remote Flutterwave plan, best-effort) |
| `/api/v1/billing/resume` | POST | Bearer | Clear a pending `cancel_at_period_end` |
| `/api/v1/billing/invoices` | GET | Bearer | List payment history (paginated) |

---

### Subscription Flow

1. Employer selects a plan (Pro or Enterprise) and billing cycle (Monthly or Yearly)
2. Frontend calls `POST /billing/checkout` with `{ plan, interval, currency }` (interval defaults to `monthly` — the billing page now sends it via a Monthly/Yearly toggle)
3. Backend picks the matching plan ID and creates a Flutterwave payment via `POST /payments`, stores a `TRIALING` subscription + `PENDING` invoice keyed by `tx_ref`
4. User is redirected to Flutterwave to complete payment
5. On successful payment, Flutterwave sends a webhook to `/api/v1/billing/webhook`
6. Backend verifies the webhook signature, checks the `webhook_receipts` idempotency ledger, verifies the transaction server-to-server (`verify_by_reference`), validates amount/currency, then flips the subscription to `ACTIVE` (clearing `trial_ends_at`, recomputing the period) and marks the invoice `PAID`
7. **Redirect fallback:** after Flutterwave redirects back to `/dashboard/billing?tx_ref=...`, the frontend calls `GET /billing/verify?tx_ref=...`, which runs the same server-to-server verification idempotently — so a delayed/failed webhook never leaves the user stuck in `TRIALING`
8. Free plan is granted automatically without payment

> Free plan must be tied to a **client/employer account**, not a talent account.

---

### Premium Add-ons (Credit-Based)

Beyond the base tiers, sell these as one-off credit purchases:

| Add-on | Price | Notes |
|--------|-------|-------|
| **Boosted job listing** | ₦5,000 each | Pin/featured placement (`allowsBoost` flag already exists) |
| **Featured company profile** | ₦10,000/mo | Premium visibility on company pages |
| **Job alert blast** | ₦3,000 per blast | Distribute a job to all matching talent (`allowsJobAlertDistribution` flag exists) |
| **Talent market report** | ₦15,000 per report | Gated premium content |

> The referral module already has a `commission` field (currently `0`). Wire it up to offer a **revenue-share referral program** later (e.g. 10% of first-year revenue for each paying company referred).

---

### Testing

Use Flutterwave test keys for local development:

```env
FLW_SECRET_KEY=FLWSECK_TEST-xxxxx
FLW_PUBLIC_KEY=FLWPUBK_TEST-xxxxx
```

Flutterwave test card: `4187427415564246` (Visa), exp `10/32`, CVV `123`, PIN `1234`.

---

### Plan Feature Limits (Implementation Reference)

| Feature | Free | Pro | Enterprise |
|---------|------|-----|------------|
| Active Job Postings | 2 | 10 | Unlimited |
| Applicant Management | Basic | Standard | Advanced |
| Recruiter Seats | 1 | 5 | Unlimited |
| Company Branding | No | Yes | Yes |
| Boost Job Listings | No | Yes | Yes |
| Job Alert Distribution | No | Yes | Yes |
| **Google Meet Interviews** | No | **Yes** | **Yes** |
| **Google Calendar Sync** | No | **Yes** | **Yes** |
| **Gmail Inbox Integration** | No | No | **Yes** |
| Analytics Dashboard | Basic | Advanced | Advanced |
| Priority Support | No | No | Yes |
| Integrations | No | No | Yes |

### Pricing Summary

| Plan | Monthly | Yearly | Yearly Saving |
|------|---------|--------|---------------|
| Free | ₦0 | ₦0 | — |
| Pro | ₦25,000/mo | ₦250,000/yr | 2 months free |
| Enterprise | ₦75,000/mo | ₦750,000/yr | 2 months free |

---

### Backend notes (implementation truth)

- **Single plan catalogue:** `src/domain/billing/plan-limits.ts` (`PLAN_LIMITS` + `TRIAL_DURATION_DAYS = 14`) is the only
  source of limits/prices. The old duplicate `plan-policy.ts` was removed. `GET /billing/plans` serves this catalogue
  so the frontend never hardcodes prices.
- **Canonical payment history:** `invoices` (migration `049`, unique `tx_ref` since `058`) is the only invoice table.
  The unused `subscription_invoices` ledger (`054`) was dropped in migration `058_billing_hardening.sql`, which also
  flipped the `subscriptions.plan` default from `'pro'` to `'free'` (fail closed).
- **New subscriptions default to `FREE`** at the DB level; paid access only comes from an explicit trial activation
  (14-day Pro on client registration, downgraded every 6h by the `trial-downgrade` BullMQ scheduler) or a verified payment.
- **Cancel/resume:** `POST /billing/cancel` sets `cancel_at_period_end` locally and best-effort cancels the remote
  Flutterwave subscription; `POST /billing/resume` clears a pending cancellation.
- **Outreach quotas (Phase 3):** `PlanLimits` also carries `allowsTalentOutreach` (Free No, Pro/Enterprise Yes) and
  `maxMonthlyOutreach` (0 / 50 / unlimited), enforced by `ReachOutUseCase` via Redis monthly counters.
