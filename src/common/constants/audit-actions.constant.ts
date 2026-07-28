export const AuditActions = {
  // Auth
  AUTH_LOGIN: "auth.login",
  AUTH_LOGOUT: "auth.logout",
  AUTH_PASSWORD_RESET: "auth.password_reset",
  AUTH_EMAIL_VERIFIED: "auth.email_verified",

  // Admin
  ADMIN_USER_INVITED: "admin.user_invited",
  ADMIN_USER_SUSPENDED: "admin.user_suspended",
  ADMIN_USER_ACTIVATED: "admin.user_activated",
  ADMIN_ROLE_CHANGED: "admin.role_changed",

  // Profile
  PROFILE_UPDATED: "profile.updated",
  PROFILE_COMPLETED: "profile.completed",

  // Jobs
  JOB_CREATED: "job.created",
  JOB_PUBLISHED: "job.published",
  JOB_CLOSED: "job.closed",

  // Applications
  APPLICATION_SUBMITTED: "application.submitted",
  APPLICATION_WITHDRAWN: "application.withdrawn",
  APPLICATION_STATUS_CHANGED: "application.status_changed",
} as const;

export type AuditAction = (typeof AuditActions)[keyof typeof AuditActions];
