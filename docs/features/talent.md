# Talent Module

## Overview

The Talent module is the core experience for individuals seeking jobs and building their careers on the platform.

## Talent Profile

### Profile Contents

- Name
- Photo
- Headline
- Bio
- Skills
- Languages
- Resume
- Portfolio
- LinkedIn
- GitHub
- Experience
- Education
- Certifications

### Profile Fields

| Field | Type | Required | Description |
|---|---|---|---|
| first_name | String | Yes | Legal first name |
| last_name | String | Yes | Legal last name |
| avatar_url | String | No | Profile photo |
| professional_title | String | Yes | Current or desired title |
| bio | Text | No | Professional summary |
| country | String | Yes | Country of residence |
| phone | String | No | Phone number |
| years_of_experience | Number | No | Total years of professional experience |
| employment_type | Enum | No | Preferred employment type |
| work_preference | Enum | No | Remote, Hybrid, or On-site |
| skills | JSONB | No | Array of skill names |
| resume_url | String | No | URL to uploaded resume |
| portfolio_url | String | No | Portfolio website URL |
| linkedin_url | String | No | LinkedIn profile URL |
| github_url | String | No | GitHub profile URL |

### Features

- Update Profile
- Upload Resume
- Upload Portfolio
- Skill Assessment
- Identity Verification
- Availability Status

## API Endpoints

```
GET    /talent/profile
PATCH  /talent/profile
PATCH  /talent/skills
PATCH  /talent/resume
PATCH  /talent/preferences
PATCH  /talent/avatar
```

## Profile Visibility

| Status | Visible to Clients | Can Apply | Can Message |
|---|---|---|---|
| Incomplete | No | No | No |
| Complete, Unverified | Yes | No | No |
| Complete, Verified | Yes | Yes | Yes |
