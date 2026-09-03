import { DomainEvent } from "@/common/events/domain-event";
import { EventName } from "@/common/enums/event.enum";

// Re-export for backward compatibility
export { EventName } from "@/common/enums/event.enum";

// =====================================
// USER EVENTS
// =====================================

export class UserRegisteredEvent extends DomainEvent {
  readonly eventName = EventName.USER_REGISTERED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly accountType: string,
    public readonly fullName?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class UserLoginEvent extends DomainEvent {
  readonly eventName = EventName.USER_LOGIN;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly provider: string,
    public readonly ipAddress?: string,
    public readonly deviceInfo?: string,
    public readonly isNewDevice: boolean = false,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class UserLogoutEvent extends DomainEvent {
  readonly eventName = EventName.USER_LOGOUT;

  constructor(
    public readonly userId: string,
    public readonly sessionId?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class UserUpdatedEvent extends DomainEvent {
  readonly eventName = EventName.USER_UPDATED;

  constructor(
    public readonly userId: string,
    public readonly changes: Record<string, any>,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class UserSuspendedEvent extends DomainEvent {
  readonly eventName = EventName.USER_SUSPENDED;

  constructor(
    public readonly userId: string,
    public readonly reason?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class UserActivatedEvent extends DomainEvent {
  readonly eventName = EventName.USER_ACTIVATED;

  constructor(
    public readonly userId: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

// =====================================
// AUTH EVENTS
// =====================================

export class EmailVerifiedEvent extends DomainEvent {
  readonly eventName = EventName.AUTH_EMAIL_VERIFIED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class PasswordResetEvent extends DomainEvent {
  readonly eventName = EventName.AUTH_PASSWORD_RESET;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class PasswordChangedEvent extends DomainEvent {
  readonly eventName = EventName.AUTH_PASSWORD_CHANGED;

  constructor(
    public readonly userId: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

// =====================================
// OTP EVENTS
// =====================================

export class OtpGeneratedEvent extends DomainEvent {
  readonly eventName = EventName.OTP_GENERATED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly type: string,
    public readonly reference: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class OtpVerifiedEvent extends DomainEvent {
  readonly eventName = EventName.OTP_VERIFIED;

  constructor(
    public readonly userId: string,
    public readonly type: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

// =====================================
// JOB ALERT EVENTS
// =====================================

export class JobAlertBlastEvent extends DomainEvent {
  readonly eventName = EventName.JOB_ALERT_BLAST;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    public readonly location: string,
    public readonly workPreference: string,
    public readonly employmentType: string,
    public readonly expiresAt: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}
