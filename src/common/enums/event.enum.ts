export enum EventName {
  // User events
  USER_REGISTERED = "user.registered",
  USER_LOGIN = "user.login",
  USER_LOGOUT = "user.logout",
  USER_UPDATED = "user.updated",
  USER_SUSPENDED = "user.suspended",
  USER_ACTIVATED = "user.activated",

  // Auth events
  AUTH_EMAIL_VERIFIED = "auth.email.verified",
  AUTH_PASSWORD_RESET = "auth.password.reset",
  AUTH_PASSWORD_CHANGED = "auth.password.changed",
  AUTH_TOKEN_REFRESHED = "auth.token.refreshed",

  // OTP events
  OTP_GENERATED = "otp.generated",
  OTP_VERIFIED = "otp.verified",
  OTP_EXPIRED = "otp.expired",
  OTP_FAILED = "otp.failed",

  // Application events
  APPLICATION_SUBMITTED = "application.submitted",
  APPLICATION_WITHDRAWN = "application.withdrawn",
  APPLICATION_STATUS_CHANGED = "application.status.changed",
  APPLICATION_SHORTLISTED = "application.shortlisted",
  APPLICATION_REJECTED = "application.rejected",

  // Job events
  JOB_CREATED = "job.created",
  JOB_PUBLISHED = "job.published",
  JOB_CLOSED = "job.closed",

  // Interview events
  INTERVIEW_SCHEDULED = "interview.scheduled",
  INTERVIEW_CANCELLED = "interview.cancelled",

  // Offer events
  OFFER_SENT = "offer.sent",
  OFFER_ACCEPTED = "offer.accepted",
  OFFER_REJECTED = "offer.rejected",

  // Notification events
  NOTIFICATION_CREATED = "notification.created",
  NOTIFICATION_SENT = "notification.sent",
  NOTIFICATION_READ = "notification.read",

  // Chat events
  CHAT_CONVERSATION_CREATED = "chat.conversation.created",
  CHAT_MESSAGE_SENT = "chat.message.sent",
  CHAT_MESSAGES_READ = "chat.messages.read",
}
