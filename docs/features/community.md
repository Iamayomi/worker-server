# Community Module

## Overview

The Community module allows users to create and join communities, participate in discussions, and organize events.

## Communities

- Create a community with name, description, and cover image
- Browse public communities
- Join / leave communities
- Community roles: admin, moderator, member
- Member management

## Posts & Discussions

- Create text posts within a community
- Comment on posts
- Rich text support
- Media attachments

## Events

### Event Types

- Online (video call link)
- In-Person (physical location)
- Hybrid

### Event Management

- Create and publish events within a community
- Set date, time, location, and max attendees
- Update or cancel events

### RSVP

- Going
- Interested
- Not Going
- Track attendee count

### Reminders

- Email reminder before event
- In-app notification

## Feed

- Personalized feed of recent posts from communities the user belongs to
- Paginated with cursor or offset-based pagination
- Supports content type filtering (posts, events)
- Trending posts based on engagement (comments, likes)
- Sorted by latest activity or trending score

## API Endpoints

```
POST   /communities
GET    /communities
GET    /communities/:id
PATCH  /communities/:id
DELETE /communities/:id

POST   /communities/:id/join
POST   /communities/:id/leave

POST   /communities/:id/posts
GET    /communities/:id/posts
GET    /communities/:id/posts/:postId
PATCH  /communities/:id/posts/:postId
DELETE /communities/:id/posts/:postId

POST   /communities/:id/posts/:postId/comments
GET    /communities/:id/posts/:postId/comments
DELETE /communities/:id/posts/:postId/comments/:commentId

POST   /communities/:id/events
GET    /communities/:id/events
GET    /communities/:id/events/:eventId
PATCH  /communities/:id/events/:eventId
DELETE /communities/:id/events/:eventId

POST   /events/:eventId/rsvp
```
