# Flutterwave Plans Setup

## Pricing Model (4 Plans, NGN billing)

**Employers/companies pay. Talent is free forever.**

Talent is the supply that attracts employers — charging them kills signups and marketplace liquidity. This model focuses all revenue on the companies doing the hiring.

All plans are created in **NGN** and billing is **NGN-only**. Flutterwave's checkout charges the customer's card in its
own currency and converts the NGN amount at Flutterwave's rate, settling to you in NGN. There is no separate USD price
book and no exchange-rate fetching in the backend — the customer's card currency determines what they see at payment.

| Plan | Who it's for | Google integrations |
|------|--------------|---------------------|
| Free | Trying it out | — |
| Starter | Solo recruiters / price-sensitive SMBs | — |
| Pro | Growing teams hiring regularly | **Google Meet interviews + Calendar sync** |
| Enterprise | High-volume enterprise hiring | **Meet + Calendar + Gmail inbox** |

### Price book (single source of truth: `src/domain/billing/plan-pricing.ts`)

| Plan | NGN |
|------|-----|
| Free | ₦0 |
| Starter | ₦7,000/mo · ₦58,800/yr |
| Pro | ₦25,000/mo · ₦210,000/yr |
| Enterprise | ₦50,000/mo · ₦420,000/yr |

Yearly = 30% off (70% of 12× monthly). Checkout passes `amount` + `currency` (always NGN) explicitly from the plan
definition, and Flutterwave handles currency conversion for international cards.

---

## Creating Plans on Flutterwave Dashboard

### Step 1: Log in to Flutterwave Dashboard

Go to https://dashboard.flutterwave.com and log in. Create one set of NGN plans (Starter, Pro, Enterprise ×
Monthly/Yearly) — international customers are served by Flutterwave's automatic currency conversion.

### Step 2: Create Subscription Plans

Navigate to **Products > Plans** and click **Create Plan**.

> The **Free** plan is handled in your app (no Flutterwave plan needed). Only create **Starter**, **Pro**
> and **Enterprise**, each in Monthly and Yearly, all in **NGN**.

---

### Plan: Starter (Monthly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Starter Monthly NGN |
| **Plan Interval** | Monthly |
| **Amount** | 7000 |
| **Currency** | NGN |
| **Plan Description** | 4 active jobs, 2 recruiter seats, basic applicant management |

Copy the **Plan ID** (e.g. `plan_starter_m`) → `.env`:
```
FLW_PLAN_ID_STARTER_MONTHLY=plan_starter_m
```

---

### Plan: Starter (Yearly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Starter Yearly NGN |
| **Plan Interval** | Yearly |
| **Amount** | 58800 |
| **Currency** | NGN |
| **Plan Description** | 4 active jobs, 2 recruiter seats, basic applicant management. Save 30%. |

Copy the **Plan ID** → `.env`:
```
FLW_PLAN_ID_STARTER_YEARLY=plan_starter_y
```

---

### Plan: Pro (Monthly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Pro Monthly NGN |
| **Plan Interval** | Monthly |
| **Amount** | 25000 |
| **Currency** | NGN |
| **Plan Description** | 10 active jobs, Google Meet video interviews, calendar sync, boost, and job alerts |

Copy the **Plan ID** → `.env`:
```
FLW_PLAN_ID_PRO_MONTHLY=plan_pro_m
```

---

### Plan: Pro (Yearly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Pro Yearly NGN |
| **Plan Interval** | Yearly |
| **Amount** | 210000 |
| **Currency** | NGN |
| **Plan Description** | 10 active jobs, Google Meet video interviews, calendar sync, boost, and job alerts. Save 30%. |

Copy the **Plan ID** → `.env`:
```
FLW_PLAN_ID_PRO_YEARLY=plan_pro_y
```

---

### Plan: Enterprise (Monthly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Enterprise Monthly NGN |
| **Plan Interval** | Monthly |
| **Amount** | 50000 |
| **Currency** | NGN |
| **Plan Description** | Unlimited jobs, Google Meet, calendar sync, Gmail inbox, recruiters, priority support, and analytics |

Copy the **Plan ID** → `.env`:
```
FLW_PLAN_ID_ENTERPRISE_MONTHLY=plan_ent_m
```

---

### Plan: Enterprise (Yearly)

| Field | Value |
|-------|-------|
| **Plan Name** | Worker Enterprise Yearly NGN |
| **Plan Interval** | Yearly |
| **Amount** | 420000 |
| **Currency** | NGN |
| **Plan Description** | Unlimited jobs, Google Meet, calendar sync, Gmail inbox, recruiters, priority support, and analytics. Save 30%. |

Copy the **Plan ID** → `.env`:
```
FLW_PLAN_ID_ENTERPRISE_YEARLY=plan_ent_y
```

> **Currency conversion hint:** plans are NGN-only. Flutterwave converts the NGN amount to the card's currency at
> checkout for international customers. The plan IDs above are optional: if empty, checkout charges the exact
> `amount`/`currency` from `plan-pricing.ts` as a one-off payment instead of a Flutterwave plan.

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
FLW_WEBHOOK_URL=http://localhost:8080/api/v1/billing/webhook
FLW_PLAN_ID_STARTER_MONTHLY=plan_starter_m        # NGN plans (optional)
FLW_PLAN_ID_STARTER_YEARLY=plan_starter_y
FLW_PLAN_ID_PRO_MONTHLY=plan_pro_m
FLW_PLAN_ID_PRO_YEARLY=plan_pro_y
FLW_PLAN_ID_ENTERPRISE_MONTHLY=plan_ent_m
FLW_PLAN_ID_ENTERPRISE_YEARLY=plan_ent_y
```

---

### API Endpoints

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/v1/billing/plans` | GET | Public | List available plans (Free, Starter, Pro, Enterprise) with limits + NGN prices |
| `/api/v1/billing/checkout` | POST | Bearer | Initialize a subscription checkout (body: `plan`, `interval`) |
| `/api/v1/billing/verify?tx_ref=...` | GET | Bearer | Confirm a checkout after Flutterwave redirect (server-to-server verify, idempotent) |
| `/api/v1/billing/webhook` | POST | `verify-hash` / `verif-hash` | Flutterwave webhook handler (idempotent via `webhook_receipts`) |
| `/api/v1/billing` | GET | Bearer | Get current company subscription + effective plan + limits |
| `/api/v1/billing/usage` | GET | Bearer | Get current usage against plan quotas (jobs, seats) |
| `/api/v1/billing/cancel` | POST | Bearer | Cancel subscription at period end (also cancels remote Flutterwave plan, best-effort) |
| `/api/v1/billing/resume` | POST | Bearer | Clear a pending `cancel_at_period_end` |
| `/api/v1/billing/invoices` | GET | Bearer | List payment history (paginated) |

---

### Subscription Flow

1. Employer selects a plan (Starter, Pro or Enterprise) and billing cycle (Monthly or Yearly)
2. Frontend calls `POST /billing/checkout` with `{ plan, interval }` (interval defaults to `monthly`)
3. Backend resolves the NGN amount/currency from `plan-pricing.ts`, picks the matching plan ID, and creates a Flutterwave payment via `POST /payments`, storing a `TRIALING` subscription + `PENDING` invoice keyed by `tx_ref`
4. User is redirected to Flutterwave to complete payment (international cards are converted by Flutterwave)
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

| Feature | Free | Starter | Pro | Enterprise |
|---------|------|---------|-----|------------|
| Active Job Postings | 2 | 4 | 10 | Unlimited |
| Applicant Management | Basic | Basic | Standard | Advanced |
| Recruiter Seats | 1 | 2 | 5 | Unlimited |
| Company Branding | No | No | Yes | Yes |
| Boost Job Listings | No | No | Yes | Yes |
| Job Alert Distribution | No | No | Yes | Yes |
| **Google Meet Interviews** | No | No | **Yes** | **Yes** |
| **Google Calendar Sync** | No | No | **Yes** | **Yes** |
| **Gmail Inbox Integration** | No | No | No | **Yes** |
| Analytics Dashboard | Basic | Basic | Advanced | Advanced |
| Priority Support | No | No | No | Yes |
| Talent Outreach | No | No | 50/mo | Unlimited |

### Pricing Summary (NGN)

| Plan | Monthly | Yearly |
|------|---------|--------|
| Free | ₦0 | ₦0 |
| Starter | ₦7,000/mo | ₦58,800/yr |
| Pro | ₦25,000/mo | ₦210,000/yr |
| Enterprise | ₦50,000/mo | ₦420,000/yr |

---

### Backend notes (implementation truth)

- **Single plan catalogue:** `src/domain/billing/plan-limits.ts` (`PLAN_LIMITS` + `TRIAL_DURATION_DAYS = 14`) is the only
  source of limits. **Prices are in `src/domain/billing/plan-pricing.ts`** (`PLAN_PRICES_NGN`, `getPlanPrice`) — NGN-only.
  Flutterwave converts NGN to the customer's card currency at checkout, so there is no rate fetching or USD price book.
  `FlutterwaveService.resolvePlan(plan, interval)` combines the price and plan ID.
  `GET /billing/plans` serves this catalogue so the frontend never hardcodes prices — the web billing page renders
  directly from it (`usePlans()`).
- **Tiers:** Free → Starter → Pro → Enterprise (`PLAN_RANK` drives `planMeetsOrExceeds`). Starter is the
  price-sensitive on-ramp (4 jobs / 2 seats); Pro adds Meet + Calendar + talent outreach; Enterprise adds Gmail.
  Yearly is 30% off.
- **Canonical payment history:** `invoices` (migration `049`, unique `tx_ref` since `058`) is the only invoice table.
  The unused `subscription_invoices` ledger (`054`) was dropped in migration `058_billing_hardening.sql`, which also
  flipped the `subscriptions.plan` default from `'pro'` to `'free'` (fail closed).
- **New subscriptions default to `FREE`** at the DB level; paid access only comes from an explicit trial activation
  (14-day Pro on client registration, downgraded every 6h by the `trial-downgrade` BullMQ scheduler) or a verified payment.
- **Cancel/resume:** `POST /billing/cancel` sets `cancel_at_period_end` locally and best-effort cancels the remote
  Flutterwave subscription; `POST /billing/resume` clears a pending cancellation.
- **Outreach quotas (Phase 3):** `PlanLimits` also carries `allowsTalentOutreach` (Free/Starter No, Pro/Enterprise Yes) and
  `maxMonthlyOutreach` (0 / 0 / 50 / unlimited), enforced by `ReachOutUseCase` via Redis monthly counters.
