export enum ContentType {
  ARTICLE = "article",
  PAGE = "page",
  MESSAGE = "message",
}

export enum ModerationStatus {
  PENDING = "pending",
  UNDER_REVIEW = "under_review",
  RESOLVED = "resolved",
  DISMISSED = "dismissed",
}

export enum ModerationAction {
  NONE = "none",
  REMOVED = "removed",
  WARNING = "warning",
}
