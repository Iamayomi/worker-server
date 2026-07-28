# Analytics Module

## Overview

Provides data-driven insights for all user types to track performance, measure success, and make informed decisions.

## Talent Analytics

| Metric | Description |
|---|---|
| Profile Views | Number of times profile was viewed |
| Resume Downloads | Number of times resume was downloaded |
| Job Matches | Number of jobs matching profile |
| Applications | Total applications submitted |
| Interview Rate | Percentage of applications leading to interviews |
| Response Rate | Percentage of applications with client response |

### Analytics Dashboard

- View trends over time
- Compare against platform averages
- Export data as CSV
- Weekly email summary (opt-in)

## Client Analytics

| Metric | Description |
|---|---|
| Job Views | Number of times job postings were viewed |
| Application Rate | Percentage of viewers who applied |
| Hiring Funnel | Conversion through each hiring stage |
| Time to Hire | Average days from posting to hire |
| Cost per Hire | Total cost divided by hires |
| Quality of Hire | Performance ratings of hired candidates |

### Hiring Funnel

```
Job Posted
  │
  ▼
Views (X)
  │
  ▼
Applications (Y)
  │
  ▼
Shortlisted (Z)
  │
  ▼
Interviews (A)
  │
  ▼
Offers (B)
  │
  ▼
Hired (C)
```

Conversion rates calculated at each stage.

### Analytics Dashboard

- Real-time data
- Customizable date ranges
- Export data as CSV/PDF
- Team performance comparison
- Weekly email summary (opt-in)

## Partner Analytics

| Metric | Description |
|---|---|
| Referrals | Total talents referred |
| Students Placed | Students successfully placed |
| Employer Engagement | Active employer partnerships |
| Program Success Rate | Percentage of program completions |
| Retention Rate | Percentage of referred talents still active |

### Analytics Dashboard

- Referral performance over time
- Program completion rates
- Partner ranking
- Export data as CSV

## API Endpoints

### Talent

```
GET    /talent/analytics
GET    /talent/analytics/profile-views
GET    /talent/analytics/applications
GET    /talent/analytics/matches
```

### Client

```
GET    /client/analytics
GET    /client/analytics/jobs
GET    /client/analytics/funnel
GET    /client/analytics/hiring
```

### Partner

```
GET    /partner/analytics
GET    /partner/analytics/referrals
GET    /partner/analytics/programs
GET    /partner/analytics/placements
```
