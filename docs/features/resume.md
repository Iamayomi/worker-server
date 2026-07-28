# Resume Module

## Overview

The Resume module allows talents to manage multiple resumes, upload existing ones, generate new ones, and receive scoring feedback.

## Capabilities

### Storage

- Multiple resumes per talent
- Set a default resume
- Delete unused resumes

### Upload

- Accept PDF format
- File size limits apply
- Virus scanning before storage

### Resume Generation

- AI-powered resume builder
- Fill in sections from profile data
- Export as PDF

### Resume Parsing

- Extract skills from uploaded resume
- Extract experience details
- Extract education information
- Extract certifications
- Map extracted data to profile fields

### Resume Score

- Overall completeness score
- Section-by-section breakdown
- Suggestions for improvement
- Comparison against job requirements

## Resume Sections

- Contact Information
- Professional Summary
- Work Experience
- Education
- Skills
- Certifications
- Projects
- Languages

## API Endpoints

```
GET    /talent/resumes
GET    /talent/resumes/:id
POST   /talent/resumes
PATCH  /talent/resumes/:id
DELETE /talent/resumes/:id
POST   /talent/resumes/:id/score
POST   /talent/resumes/parse
```
