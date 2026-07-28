# Notification Module

## Overview

The Notification module delivers timely updates to users across multiple channels.

## Channels

- In-App
- Email
- Push Notification

## Notification Events

| Event | Recipient | Channel |
|---|---|---|
| Application Received | Client | In-App, Email |
| Application Status Changed | Talent | In-App, Email |
| Interview Scheduled | Talent, Client | In-App, Email |
| Interview Reminder | Talent, Client | In-App, Email, Push |
| Offer Sent | Talent | In-App, Email |
| Message Received | Talent, Client | In-App, Push |
| Job Approved | Client | In-App, Email |
| Verification Complete | Talent, Client, Partner | In-App, Email |
| Subscription Expiring | Client | Email |
| New Job Match | Talent | In-App, Email |

## Notification Preferences

Users can configure:

- Enable/disable email notifications
- Enable/disable push notifications
- Enable/disable in-app notifications
- Per-event type preferences

## API Endpoints

```
GET    /notifications
GET    /notifications/unread-count
PATCH  /notifications/:id/read
PATCH  /notifications/read-all
DELETE /notifications/:id
GET    /notifications/preferences
PATCH  /notifications/preferences
```
