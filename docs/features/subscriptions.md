# Subscription Plans

## Overview

Tiered subscription model that provides value at each level while encouraging upgrades.

## Talent Plans

### Free

| Feature | Included |
|---|---|
| Profile | Yes |
| Apply to Jobs | Limited |
| Resume Upload | 1 |
| Basic Search | Yes |
| Messaging | No |

### Premium

| Feature | Included |
|---|---|
| Everything in Free | Yes |
| Unlimited Applications | Yes |
| Unlimited Resumes | Yes |
| AI Resume Review | Yes |
| AI Career Coach | Yes |
| Priority Visibility | Yes |
| Advanced Search | Yes |
| Messaging | Yes |
| Saved Jobs | Unlimited |
| Analytics | Basic |

## Client Plans

### Starter

| Feature | Included |
|---|---|
| Job Posts | Limited |
| Team Members | 1 |
| Talent Search | Basic |
| Applications | Yes |
| Messaging | Yes |
| Analytics | Basic |

### Growth

| Feature | Included |
|---|---|
| Everything in Starter | Yes |
| More Job Posts | Yes |
| Team Members | Up to 5 |
| Talent Search | Advanced |
| Analytics | Standard |
| Candidate Tracking | Yes |
| Interview Scheduling | Yes |
| Priority Support | Yes |

### Enterprise

| Feature | Included |
|---|---|
| Everything in Growth | Yes |
| Unlimited Job Posts | Yes |
| Unlimited Team Members | Yes |
| API Access | Yes |
| Dedicated Support | Yes |
| Advanced Analytics | Yes |
| Custom Integrations | Yes |
| SLA | Yes |
| White Label Options | Yes |

## Plan Management

- Upgrade or downgrade at any time
- Prorated billing for mid-cycle changes
- Cancel anytime with immediate or end-of-cycle effect
- Restore cancelled subscription within 30 days

## API Endpoints

```
GET    /subscriptions
GET    /subscriptions/plans
POST   /subscriptions
PATCH  /subscriptions/:id
DELETE /subscriptions/:id
GET    /subscriptions/:id/invoices
```
