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

### API Endpoints to Implement

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/billing/plans` | GET | List available plans (Free, Pro, Enterprise) |
| `/api/v1/billing/checkout` | POST | Initialize a subscription checkout |
| `/api/v1/billing/webhook` | POST | Flutterwave webhook handler |
| `/api/v1/billing` | GET | Get current company subscription + limits |
| `/api/v1/billing/cancel` | POST | Cancel subscription |
| `/api/v1/billing/invoices` | GET | List payment history |

---

### Subscription Flow

1. Employer selects a plan (Pro or Enterprise) and billing cycle (Monthly or Yearly)
2. Backend picks the matching plan ID and creates a Flutterwave subscription via `POST /subscriptions`
3. Flutterwave returns a `subscription_code` and payment link
4. User is redirected to Flutterwave to complete payment
5. On successful payment, Flutterwave sends a webhook to `/api/v1/billing/webhook`
6. Backend verifies the webhook signature, updates subscription status in DB
7. Free plan is granted automatically without payment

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
