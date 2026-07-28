# Messaging Module

## Overview

The Messaging module enables real-time communication between talents and clients.

## Participants

- Talent ↔ Client
- Client ↔ Partner
- Talent ↔ Partner

## Features

- Text messages
- Attachments
- Read receipts
- Typing indicator
- Message history
- Conversation list

## Message Types

- Text
- File attachment
- Image
- System message (e.g., "Application status changed")

## Conversation Rules

- Talent can message a client after applying to their job
- Client can message a talent after shortlisting or scheduling interview
- Messages are private between participants
- No group messaging in initial release

## Read Receipts

- Sent: Message delivered
- Delivered: Message received by device
- Read: Message viewed by recipient

## API Endpoints

```
GET    /conversations
GET    /conversations/:id
POST   /conversations
GET    /conversations/:id/messages
POST   /conversations/:id/messages
PATCH  /conversations/:id/read
```

## WebSocket Events

```
Namespace: /chat

Events:
  - send_message
  - receive_message
  - typing_start
  - typing_stop
  - mark_read
  - online_status
```
