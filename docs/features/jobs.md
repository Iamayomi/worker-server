# Job Module

## Overview

The Job module handles job posting, search, filtering, and recommendation for the platform.

## Job Types

- Full-time
- Part-time
- Internship
- Graduate Program
- Contract
- Freelance
- Temporary

## Work Modes

- Remote
- Hybrid
- Onsite

## Salary Types

- Fixed
- Range
- Negotiable

## Job Information

### Required Fields

- Title
- Description
- Responsibilities
- Requirements
- Benefits
- Skills
- Experience level
- Department
- Location

### Optional Fields

- Salary range
- Application deadline
- Number of openings
- Visa sponsorship
- Relocation assistance

## Job Search

### Filters

- Keyword
- Skills
- Country
- State
- City
- Salary
- Experience
- Company
- Employment Type
- Remote
- Posted Date

### Sorting

- Newest
- Salary
- Most Relevant

## Job Recommendation Engine

### Input Signals

- Skills
- Experience
- Preferred Location
- Employment Type
- Salary Expectation
- Career Interests

### Recommendations

- Jobs
- Companies
- Courses
- Certifications

## Job Lifecycle

```
Draft
  │
  ▼
Published
  │
  ▼
Receiving Applications
  │
  ▼
Closing
  │
  ▼
Filled / Expired
```

## API Endpoints

```
GET    /jobs
GET    /jobs/:id
POST   /jobs
PATCH  /jobs/:id
DELETE /jobs/:id
GET    /jobs/search
GET    /jobs/recommended
```
