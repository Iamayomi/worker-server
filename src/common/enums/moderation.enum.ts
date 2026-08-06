export enum ContentType {
  POST = "post",
  PAGE = "page",
  MESSAGE = "message",
  COMMENT = "comment",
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
