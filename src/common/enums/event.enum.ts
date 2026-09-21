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

  // Notification events
  NOTIFICATION_CREATED = "notification.created",
  NOTIFICATION_SENT = "notification.sent",
  NOTIFICATION_READ = "notification.read",

  // Job alert events
  JOB_ALERT_BLAST = "job.alert.blast",

  // Billing events
  BILLING_SUBSCRIPTION_RECEIPT = "billing.subscription.receipt",
  BILLING_TRIAL_STARTED = "billing.trial.started",
  BILLING_SUBSCRIPTION_CANCELLED = "billing.subscription.cancelled",
  BILLING_SUBSCRIPTION_EXPIRED = "billing.subscription.expired",
  BILLING_PAYMENT_FAILED = "billing.payment.failed",
  BILLING_SUBSCRIPTION_RENEWAL_REMINDER = "billing.subscription.renewal.reminder",
}
