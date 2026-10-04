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
    public readonly code?: string,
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

// =====================================
// BILLING EVENTS
// =====================================

export class SubscriptionReceiptEvent extends DomainEvent {
  readonly eventName = EventName.BILLING_SUBSCRIPTION_RECEIPT;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly plan: string,
    public readonly amount: number,
    public readonly currency: string,
    public readonly txRef?: string,
    public readonly paidDate?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class TrialStartedEvent extends DomainEvent {
  readonly eventName = EventName.BILLING_TRIAL_STARTED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly plan: string,
    public readonly trialEndDate?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class SubscriptionCancelledEvent extends DomainEvent {
  readonly eventName = EventName.BILLING_SUBSCRIPTION_CANCELLED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly plan?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class PaymentFailedEvent extends DomainEvent {
  readonly eventName = EventName.BILLING_PAYMENT_FAILED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly plan?: string,
    public readonly amount?: number,
    public readonly currency?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class SubscriptionExpiredEvent extends DomainEvent {
  readonly eventName = EventName.BILLING_SUBSCRIPTION_EXPIRED;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly plan?: string,
    public readonly expiredDate?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class SubscriptionRenewalReminderEvent extends DomainEvent {
  readonly eventName = EventName.BILLING_SUBSCRIPTION_RENEWAL_REMINDER;

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly plan?: string,
    public readonly renewalDate?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}
