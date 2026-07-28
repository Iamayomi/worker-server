# Verification Module

## Overview

Trust-building feature that verifies the identity and legitimacy of companies and talents on the platform.

## Company Verification

### Requirements

- Business Registration document
- Tax Information
- Official Website
- Domain Email (must match company domain)

### Verification Status

| Status | Description |
|---|---|
| Not Started | Company has not initiated verification |
| Pending Review | Documents submitted, under review |
| Verified | Company identity confirmed |
| Rejected | Verification failed (with reason) |
| Expired | Verification needs renewal |

### Verified Badge

Verified companies receive a trust badge displayed on:
- Company profile
- Job postings
- Search results
- Candidate communications

### Verification Flow

```
Company initiates verification
  │
  ▼
Submits business documents
  │
  ▼
Submits tax information
  │
  ▼
Verifies domain email
  │
  ▼
Under admin review
  │
  ├──▶ Verified ──▶ Trust badge granted
  │
  └──▶ Rejected ──▶ Reason provided ──▶ Resubmit allowed
```

## Talent Verification

### Requirements

- Email verification (mandatory)
- Phone number verification (mandatory)
- Government ID (optional, for enhanced trust)
- Skills Assessment (optional)
- Work Experience Verification (optional)

### Verification Levels

| Level | Requirements | Badge |
|---|---|---|
| Basic | Email + Phone verified | Blue badge |
| Enhanced | + Government ID | Gold badge |
| Professional | + Skills Assessment | Green badge |
| Verified Professional | + Work Experience | Platinum badge |

### Verification Flow

```
Talent completes registration
  │
  ▼
Email verified (mandatory)
  │
  ▼
Phone verified (mandatory)
  │
  ▼
Basic verification complete
  │
  ├──▶ Optional: Submit Government ID
  │         │
  │         ▼
  │    Admin review
  │         │
  │         ├──▶ Verified ──▶ Enhanced badge
  │         └──▶ Rejected ──▶ Reason provided
  │
  ├──▶ Optional: Skills Assessment
  │         │
  │         ▼
  │    Assessment completed
  │         │
  │         ▼
  │    Professional badge
  │
  └──▶ Optional: Work Experience Verification
            │
            ▼
       Admin review
            │
            ├──▶ Verified ──▶ Platinum badge
            └──▶ Rejected ──▶ Reason provided
```

## API Endpoints

### Company

```
POST   /client/verification
GET    /client/verification/status
POST   /client/verification/documents
```

### Talent

```
POST   /talent/verification
GET    /talent/verification/status
POST   /talent/verification/phone
POST   /talent/verification/government-id
POST   /talent/verification/skills
POST   /talent/verification/experience
```

### Admin

```
GET    /admin/verifications
PATCH  /admin/verifications/:id
GET    /admin/verifications/:id/documents
```
