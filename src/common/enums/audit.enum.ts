export enum AuditAction {
  USER_REPORTED = "user_reported",
  REPORT_REVIEWED = "report_reviewed",
  USER_BLOCKED = "user_blocked",
  USER_UNBLOCKED = "user_unblocked",
  USER_SUSPENDED = "user_suspended",
  USER_ACTIVATED = "user_activated",
  USER_BANNED = "user_banned",
  CONTENT_REPORTED = "content_reported",
  CONTENT_REVIEWED = "content_reviewed",
  CONTENT_REMOVED = "content_removed",
  FRAUD_SIGNAL_REVIEWED = "fraud_signal_reviewed",
  ACCOUNTS_MERGED = "accounts_merged",
  LOGIN = "login",
  LOGOUT = "logout",
  FAILED_LOGIN = "failed_login",
  PASSWORD_RESET = "password_reset",
}

export enum AuditTargetType {
  USER = "user",
  REPORT = "report",
  BLOCK = "block",
  CONTENT = "content",
  MESSAGE = "message",
  FRAUD_SIGNAL = "fraud_signal",
  ACCOUNT = "account",
}

export enum AuditSeverity {
  INFO = "info",
  WARNING = "warning",
  CRITICAL = "critical",
}
