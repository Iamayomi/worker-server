export enum NotificationType {
  EMAIL = "email",
  IN_APP = "in_app",
  PUSH = "push",
}

export enum NotificationStatus {
  PENDING = "pending",
  SENT = "sent",
  DELIVERED = "delivered",
  FAILED = "failed",
  READ = "read",
}

export enum NotificationCategory {
  AUTH = "auth",
  SYSTEM = "system",
  JOB = "job",
  APPLICATION = "application",
  OFFER = "offer",
  CHAT = "chat",
  FOLLOW = "follow",
  INTERVIEW = "interview",
  BILLING = "billing",
  OUTREACH = "outreach",
  TALENT = "talent",
}
