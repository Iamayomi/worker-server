# AI Features

## Overview

AI-powered features that enhance the experience for all user types by providing intelligent recommendations, content generation, and analysis.

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ✅ | Implemented |
| ⬜ | Planned / Not implemented |
| ❌ | Removed from scope |

---

## Talent Features

### Resume Review (⬜)

- Analyze uploaded resume
- Identify strengths and weaknesses
- Provide actionable improvement suggestions
- Score resume against target role

### Resume Builder (❌ Removed from scope)

- Generate resume from profile data
- Multiple template options
- Export as PDF
- Optimize for ATS (Applicant Tracking Systems)

### Resume Parsing (❌ Removed from scope)

- Extract skills, experience, education, certifications from uploaded documents
- Map extracted data to profile fields

### Resume Scoring (❌ Removed from scope)

- Overall completeness score
- Section-by-section breakdown
- Suggestions for improvement
- Comparison against job requirements

### Skill Gap Analysis (⬜)

- Compare current skills against target role
- Identify missing skills
- Recommend courses and certifications
- Track skill development over time

### Job Match Score (⬜)

- Score each job against talent profile
- Factor in skills, experience, location, salary
- Explain match reasoning
- Rank jobs by match quality

### Career Suggestions (⬜)

- Recommend career paths based on profile
- Suggest next career moves
- Identify trending roles
- Highlight industry opportunities

### Interview Practice (⬜)

- AI-generated interview questions
- Practice with mock interviews
- Receive feedback on responses
- Improve communication skills

---

## Client Features

### Candidate Match Score (⬜)

- Score candidates against job requirements
- Factor in skills, experience, education
- Highlight best-fit candidates
- Provide reasoning for scores

### Resume Summaries (⬜)

- Generate concise summaries of resumes
- Highlight key qualifications
- Compare candidates side-by-side
- Save review time

### Job Description Generator (⬜)

- Generate job descriptions from requirements
- Optimize for search and visibility
- Include industry best practices
- Tailor to company culture

### Interview Question Generator (⬜)

- Generate role-specific interview questions
- Technical and behavioral questions
- Include evaluation criteria
- Adapt to experience level

### Candidate Ranking (⬜)

- Rank candidates for a position
- Multi-factor scoring
- Customizable ranking criteria
- Export rankings

---

## Admin Features

### Fraud Detection (⬜)

- Identify suspicious account behavior
- Detect fake profiles
- Flag unusual activity patterns
- Automated alerts

### Spam Detection (⬜)

- Filter spam job postings
- Detect duplicate listings
- Identify scam postings
- Content moderation

### Duplicate Detection (⬜)

- Identify duplicate accounts
- Merge duplicate profiles
- Prevent account proliferation
- Maintain data integrity

---

## Implemented AI-Adjacent Features

### Job Recommendations (✅)

**Endpoint:** `GET /jobs/recommendations` (authenticated talent)

**Logic:** SQL `LIKE`-based skill matching — fetches the talent's `skills` array and queries published jobs whose `skills_required` column contains a LIKE match against any of the talent's skills. Results ordered by `created_at DESC`.

**Code:**
- `src/domain/jobs/use-cases/recommend-jobs.usecase.ts`
- `src/infrastructure/database/jobs/job.repository.ts` — `findPublishedBySkills()`
- `src/presentation/jobs/jobs.controller.ts`

**Limitations:** Basic string matching, not semantic/AI-based. No scoring beyond presence/absence matching.

### PostgreSQL Full-Text Search (✅)

**Code:** `src/infrastructure/database/base/base.repository.ts`
- `postgresFullTextSearch()` — Uses `to_tsvector` / `plainto_tsquery`
- `findByJsonbContains()` — JSONB `@>` containment queries

Available as infrastructure for future search/matching features.

### Skills Data Model (✅)

| Entity | Field | Type |
|--------|-------|------|
| Talent Profile | `skills` | `simple-array` (string[]) |
| Job Listing | `skills_required` | `simple-array` (string[]) |

These fields serve as the foundation for any AI-driven skill matching.

---

## Premium / Monetized AI Features

From `docs/features/subscriptions.md` and `docs/features/payments.md`:

| Feature | Plan | Status |
|---------|------|--------|
| AI Resume Review | Premium Talent | ⬜ |
| AI Career Coach | Premium Talent | ⬜ |

---

## Dependencies / Infrastructure

### Current

| Dependency | Use |
|------------|-----|
| `firebase-admin` | Push notifications (not AI) |

### Needed for Future AI Features

| Dependency | Purpose |
|------------|---------|
| `openai` or similar | LLM API integration (GPT, Claude, etc.) |
| pgvector extension | Semantic search / embeddings in PostgreSQL |
| `langchain` (optional) | LLM orchestration framework |

### Environment Variables Needed

```
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4
AI_FEATURES_ENABLED=false
```

---

## Feature Flags

All AI features should be gated behind a feature flag (`AI_FEATURES_ENABLED`) so they can be toggled without deployment.
