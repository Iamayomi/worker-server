# Interview Module

## Overview

The Interview module manages the scheduling, execution, and follow-up of interviews between clients and candidates.

## Features

- Interview Scheduling
- Calendar Integration
- Video Meeting Link
- Feedback
- Reschedule
- Reminder

## Interview Status

| Status | Description |
|---|---|
| Scheduled | Interview has been set up |
| Completed | Interview has taken place |
| Cancelled | Interview has been cancelled |
| Rescheduled | Interview has been moved to a new time |

## Scheduling

### Interview Types

- Video Call
- Phone Call
- In-Person
- Technical Assessment

### Scheduling Flow

```
Client schedules interview
  │
  ▼
Candidate receives invitation
  │
  ├──▶ Accept ──▶ Scheduled ──▶ Completed ──▶ Feedback
  │
  ├──▶ Decline ──▶ Cancelled
  │
  └──▶ Request Reschedule ──▶ Rescheduled ──▶ Confirm ──▶ Scheduled
```

## Calendar

- Sync with Google Calendar
- Sync with Outlook Calendar
- ICS file download
- Time zone detection

## Reminders

- Email reminder 24 hours before
- Email reminder 1 hour before
- In-app notification

## Feedback

After interview completion:
- Client provides rating (1-5)
- Client adds notes
- Candidate receives feedback summary

## API Endpoints

```
POST   /interviews
GET    /interviews
GET    /interviews/:id
PATCH  /interviews/:id
PATCH  /interviews/:id/status
POST   /interviews/:id/feedback
GET    /interviews/calendar
```
