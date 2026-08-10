export enum CommunityRole {
  ADMIN = "admin",
  MODERATOR = "moderator",
  MEMBER = "member",
}

export enum CommunityVisibility {
  PUBLIC = "public",
  PRIVATE = "private",
}

export enum CommunityStatus {
  ACTIVE = "active",
  SUSPENDED = "suspended",
  CLOSED = "closed",
}

export enum CommunityPostStatus {
  PUBLISHED = "published",
  HIDDEN = "hidden",
  REMOVED = "removed",
}

export enum CommunityMemberStatus {
  ACTIVE = "active",
  BANNED = "banned",
}

export enum CommunityPostPolicy {
  MEMBERS_ONLY = "members_only",
  ANYONE_AUTHED = "anyone_authed",
}

export enum CommunityEventType {
  ONLINE = "online",
  IN_PERSON = "in_person",
  HYBRID = "hybrid",
}

export enum CommunityEventStatus {
  DRAFT = "draft",
  PUBLISHED = "published",
  CANCELLED = "cancelled",
}

export enum EventRsvpStatus {
  GOING = "going",
  INTERESTED = "interested",
  NOT_GOING = "not_going",
}

export enum CommunityCommentStatus {
  ACTIVE = "active",
  REMOVED = "removed",
}
