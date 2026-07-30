# Notification Module

## Overview

The Notification module delivers timely updates to users across multiple channels via a queue-based architecture.

## Architecture

```
Event → NotificationHandler → QueueService (BullMQ) → NotificationProcessor
                                                          ├── Email    → ResendService
                                                          ├── In-App   → NotificationRepository
                                                          └── Push     → PushNotificationService → Firebase Cloud Messaging
```

- **`NotificationHandler`** — Event handler that enqueues notification jobs (in-app, email, push).
- **`QueueService.addNotificationJob()`** — Enqueues to the BullMQ `notification` queue.
- **`NotificationProcessor`** — Processes jobs: creates a `Notification` DB record, dispatches via the appropriate channel, updates status.
- **`PushNotificationService`** — Sends via Firebase Admin SDK (`sendEachForMulticast`) using stored FCM device tokens.

## Channels

| Channel | Status | Implementation |
|---------|--------|---------------|
| In-App | ✅ | Stored in `notifications` table, retrieved via API |
| Email | ✅ | Via `ResendService` (SendGrid-compatible) |
| Push | ✅ | Via Firebase Cloud Messaging (Admin SDK) |

## Infrastructure

### Device Tokens

Table: `device_tokens`

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID PK | |
| `user_id` | UUID FK | Owner |
| `token` | VARCHAR(512) | FCM token |
| `platform` | ENUM | `ios`, `android`, `web` |
| `is_active` | BOOLEAN | Soft-deactivation flag |

### Firebase Configuration

| Env Variable | Description |
|-------------|-------------|
| `FIREBASE_PROJECT_ID` | GCP project ID |
| `FIREBASE_PRIVATE_KEY` | Service account private key |
| `FIREBASE_CLIENT_EMAIL` | Service account email |

Push notifications gracefully degrade — if Firebase is not configured, `send()` returns `false` and logs a warning.

### Notification Entity

Table: `notifications`

| Column | Type |
|--------|------|
| `id` | UUID PK |
| `user_id` | UUID FK, indexed |
| `type` | ENUM: `email`, `in_app`, `push` |
| `category` | ENUM: `auth`, `application`, `interview`, `offer`, `rejection`, `system` |
| `title` | VARCHAR(255) |
| `message` | TEXT |
| `status` | ENUM: `pending`, `sent`, `delivered`, `failed`, `read` |
| `email_id` | VARCHAR(255) (Resend reference) |
| `sent_at` | TIMESTAMPTZ |
| `read_at` | TIMESTAMPTZ |
| `metadata` | JSONB |

## API Endpoints

All endpoints require `BearerTokenGuard`:

| Method | Path | Description | Status |
|--------|------|-------------|--------|
| `GET` | `/notifications` | List user notifications (paginated, optional `unreadOnly`) | ✅ |
| `GET` | `/notifications/unread-count` | Unread notification count | ✅ |
| `PATCH` | `/notifications/:id/read` | Mark single notification as read | ✅ |
| `PATCH` | `/notifications/read-all` | Mark all as read | ✅ |
| `POST` | `/notifications/device-token` | Register FCM device token | ✅ |
| `DELETE` | `/notifications/device-token/:token` | Unregister FCM device token | ✅ |

## Notification Preferences

⬜ Not yet implemented. Planned:
- Enable/disable per-channel (email, push, in-app)
- Per-event type preferences
- Stored in `notification_preferences` table

## Notification Events

The following events are defined in code (`NotificationCategory` enum) and can be dispatched via `NotificationHandler`:

| Event | Channel Support | Dispatched In Code? |
|-------|----------------|---------------------|
| Auth-related | In-App, Email | ✅ (via `AuthEventPublisher`) |
| Application received/changed | In-App, Email | ✅ (via `ApplicationEventPublisher`) |
| Chat message received | In-App, Push | ✅ (via `ChatEventPublisher`) |
| Interview scheduled | — | ⬜ |
| Offer sent | — | ⬜ |
| Subscription expiring | — | ⬜ |
| New job match | — | ⬜ |

## Queue

- Queue name: `notification` (BullMQ)
- Priority: Email jobs get priority 1, others get priority 2
- Retries: 3 attempts with exponential backoff
