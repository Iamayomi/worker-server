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
// APPLICATION EVENTS
// =====================================

export class ApplicationSubmittedEvent extends DomainEvent {
  readonly eventName = EventName.APPLICATION_SUBMITTED;

  constructor(
    public readonly applicationId: string,
    public readonly userId: string,
    public readonly jobId: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class ApplicationStatusChangedEvent extends DomainEvent {
  readonly eventName = EventName.APPLICATION_STATUS_CHANGED;

  constructor(
    public readonly applicationId: string,
    public readonly userId: string,
    public readonly jobId: string,
    public readonly oldStatus: string,
    public readonly newStatus: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class ApplicationShortlistedEvent extends DomainEvent {
  readonly eventName = EventName.APPLICATION_SHORTLISTED;

  constructor(
    public readonly applicationId: string,
    public readonly userId: string,
    public readonly jobId: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class ApplicationRejectedEvent extends DomainEvent {
  readonly eventName = EventName.APPLICATION_REJECTED;

  constructor(
    public readonly applicationId: string,
    public readonly userId: string,
    public readonly jobId: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    public readonly reason?: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

// =====================================
// INTERVIEW EVENTS
// =====================================

export class InterviewScheduledEvent extends DomainEvent {
  readonly eventName = EventName.INTERVIEW_SCHEDULED;

  constructor(
    public readonly applicationId: string,
    public readonly userId: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    public readonly date: string,
    public readonly time: string,
    public readonly interviewType: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

// =====================================
// OFFER EVENTS
// =====================================

export class OfferSentEvent extends DomainEvent {
  readonly eventName = EventName.OFFER_SENT;

  constructor(
    public readonly applicationId: string,
    public readonly userId: string,
    public readonly jobTitle: string,
    public readonly companyName: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

// =====================================
// CHAT EVENTS
// =====================================

export class ChatConversationCreatedEvent extends DomainEvent {
  readonly eventName = EventName.CHAT_CONVERSATION_CREATED;

  constructor(
    public readonly conversationId: string,
    public readonly userId1: string,
    public readonly userId2: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class ChatMessageSentEvent extends DomainEvent {
  readonly eventName = EventName.CHAT_MESSAGE_SENT;

  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly senderId: string,
    public readonly content: string,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}

export class ChatMessagesReadEvent extends DomainEvent {
  readonly eventName = EventName.CHAT_MESSAGES_READ;

  constructor(
    public readonly conversationId: string,
    public readonly userId: string,
    public readonly count: number,
    correlationId?: string,
  ) {
    super(correlationId);
  }
}
