export enum QueueName {
  FILE_UPLOAD = "file-upload",
  EVENTS = "events",
  ANALYTICS = "analytics",
  INTERVIEW_REMINDERS = "interview-reminders",
  JOB_EXPIRY = "job-expiry",
  TRIAL_DOWNGRADE = "trial-downgrade",
  SUBSCRIPTION_REMINDERS = "subscription-reminders",
  JOB_ALERT_DIGEST = "job-alert-digest",
  OTP_CLEANUP = "otp-cleanup",
  JOB_FETCHER = "job-fetcher",
}

export enum JobName {
  UPLOAD_FILE = "upload-file",
  PROCESS_EVENT = "process-event",
  WEEKLY_ANALYTICS_SUMMARY = "weekly-analytics-summary",
  SEND_INTERVIEW_REMINDER = "send-interview-reminder",
  EXPIRE_OVERDUE_JOBS = "expire-overdue-jobs",
  DOWNGRADE_EXPIRED_TRIALS = "downgrade-expired-trials",
  SEND_SUBSCRIPTION_RENEWAL_REMINDERS = "send-subscription-renewal-reminders",
  DAILY_JOB_ALERT_DIGEST = "daily-job-alert-digest",
  CLEANUP_EXPIRED_OTPS = "cleanup-expired-otps",
  FETCH_EXTERNAL_JOBS = "fetch-external-jobs",
}
