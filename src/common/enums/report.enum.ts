export enum ReportReason {
  SPAM = "spam",
  HARASSMENT = "harassment",
  SCAM = "scam",
  INAPPROPRIATE_CONTENT = "inappropriate_content",
  OTHER = "other",
}

export enum ReportStatus {
  PENDING = "pending",
  UNDER_REVIEW = "under_review",
  RESOLVED = "resolved",
  DISMISSED = "dismissed",
}

export enum ReportAction {
  NONE = "none",
  WARNING = "warning",
  SUSPENSION = "suspension",
  BAN = "ban",
}
