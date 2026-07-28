# Client Module

## Overview

The Client module handles company profiles, job posting, talent search, and candidate management for organizations hiring talent.

## Company Profile

### Profile Contents

- Company Name
- Industry
- Website
- Company Size
- Description
- Logo
- Social Links

### Company Fields

| Field | Type | Required | Description |
|---|---|---|---|
| company_name | String | Yes | Official company name |
| industry | String | Yes | Primary industry |
| company_size | String | Yes | Number of employees |
| website | String | No | Company website URL |
| company_description | Text | No | About the company |
| logo_url | String | No | Company logo |
| country | String | Yes | Company location |
| contact_first_name | String | Yes | Primary contact first name |
| contact_last_name | String | Yes | Primary contact last name |
| phone | String | No | Contact phone number |
| verification_status | Enum | No | Verification status |

## Features

- Multiple Job Posts
- Team Members
- Analytics
- Talent Search
- Saved Candidates

## Talent Search

### Search Criteria

- Skills
- Experience
- Country
- Availability
- Languages
- Certifications

### Filters

- Years of Experience
- Salary Expectation
- Work Preference

## Team Members

### Roles

| Role | Permissions |
|---|---|
| Owner | Full access. Manage team, billing, and all features |
| Admin | Most features. Cannot manage billing or owner settings |
| Recruiter | Post jobs, review applications, manage candidates |

## API Endpoints

```
GET    /client/profile
PATCH  /client/profile
PATCH  /client/company
PATCH  /client/logo
POST   /client/verification
GET    /client/search-talent
GET    /client/saved-candidates
POST   /client/saved-candidates
DELETE /client/saved-candidates/:id
```
