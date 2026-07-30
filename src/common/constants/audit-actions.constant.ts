export const AuditAction = {
  // User
  USER_REGISTERED: "user.registered",
  USER_LOGIN: "user.login",
  USER_LOGOUT: "user.logout",
  USER_UPDATED: "user.updated",
  USER_SUSPENDED: "user.suspended",
  USER_ACTIVATED: "user.activated",
  USER_DELETED: "user.deleted",

  // Profile
  PROFILE_CREATED: "profile.created",
  PROFILE_UPDATED: "profile.updated",
  PROFILE_VERIFIED: "profile.verified",

  // Jobs
  JOB_CREATED: "job.created",
  JOB_UPDATED: "job.updated",
  JOB_DELETED: "job.deleted",
  JOB_STATUS_CHANGED: "job.status.changed",

  // Applications
  APPLICATION_SUBMITTED: "application.submitted",
  APPLICATION_STATUS_CHANGED: "application.status.changed",
  APPLICATION_WITHDRAWN: "application.withdrawn",

  // Auth
  PASSWORD_RESET: "password.reset",
  EMAIL_VERIFIED: "email.verified",
  OTP_GENERATED: "otp.generated",
  OTP_VERIFIED: "otp.verified",
  INVITATION_SENT: "invitation.sent",
  INVITATION_ACCEPTED: "invitation.accepted",
} as const;

export type AuditActionType = (typeof AuditAction)[keyof typeof AuditAction];
