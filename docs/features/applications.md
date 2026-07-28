# Application Module

## Overview

The Application module manages the flow from when a talent applies for a job through to hiring or rejection.

## Application Status

| Status | Description |
|---|---|
| Applied | Talent has submitted an application |
| Under Review | Client is reviewing the application |
| Shortlisted | Client has shortlisted the candidate |
| Interview | Candidate has been invited to interview |
| Assessment | Candidate is taking an assessment |
| Offer | Offer has been extended to the candidate |
| Rejected | Application has been rejected |
| Accept | Candidate has accepted the offer |
| Withdrawn | Talent has withdrawn the application |

## Talent Actions

- Apply to a job
- Withdraw an application
- Track application progress
- View application history

## Client Actions

- Review applications
- Reject candidates
- Shortlist candidates
- Schedule interviews
- Extend offers
- Hire candidates

## Application Lifecycle

```
Applied
  │
  ▼
Under Review
  │
  ├──▶ Shortlisted ──▶ Interview ──▶ Offer ──▶ Accepted ──▶ Hired
  │         │              │
  │         │              ▼
  │         │          Assessment
  │         │              │
  │         │              ▼
  │         └──────── Rejected
  │
  └──▶ Rejected

At any point:
  Talent ──▶ Withdrawn
```

## API Endpoints

### Talent

```
POST   /applications
GET    /applications
GET    /applications/:id
DELETE /applications/:id
```

### Client

```
GET    /client/applications
PATCH  /client/applications/:id/status
POST   /client/applications/:id/interview
POST   /client/applications/:id/offer
```
