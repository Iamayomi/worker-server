# Partner Module

## Overview

The Partner module enables organizations like universities, recruitment agencies, training providers, bootcamps, communities, NGOs, and government agencies to collaborate with the platform.

## Partner Types

| Type | Description |
|---|---|
| University | Higher education institutions |
| Bootcamp | Training and coding bootcamps |
| NGO | Non-governmental organizations |
| Community | Developer communities and groups |
| Recruitment Agency | Staffing and recruitment firms |
| Government | Government agencies and programs |
| Assessment Provider | Skills assessment organizations |
| Training Provider | Professional training organizations |

## Partner Profile

### Profile Contents

- Organization Name
- Partner Type
- Website
- Country
- Description
- Logo
- Contact Person (First Name, Last Name)
- Phone
- Verification Status

## Features

- Referral Management
- Student Programs
- Employer Partnerships
- Graduate Tracking
- Reports

## Referral Management

Partners can refer talents to the platform.

- Bulk talent referrals
- Individual referrals
- Track referral status
- Referral analytics

### Referral Flow

```
Partner identifies talent
  │
  ▼
Refers talent to platform
  │
  ▼
Talent receives invitation
  │
  ▼
Talent registers
  │
  ▼
Referral tracked
  │
  ▼
Partner sees status in dashboard
```

## Student Programs

Partners can manage programs for their students.

- Create programs
- Enroll students
- Track progress
- Employer connections
- Graduate placement tracking

## Employer Partnerships

Partners can connect with clients on the platform.

- Partner with multiple employers
- Share candidate pools
- Coordinate hiring drives
- Track partnership metrics

## API Endpoints

```
GET    /partner/profile
PATCH  /partner/profile
PATCH  /partner/logo
POST   /partner/verification
GET    /partner/referrals
POST   /partner/referrals
GET    /partner/referrals/:id
GET    /partner/programs
POST   /partner/programs
GET    /partner/programs/:id
PATCH  /partner/programs/:id
GET    /partner/analytics
```
