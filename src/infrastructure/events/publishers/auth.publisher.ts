import { Inject, Injectable } from "@nestjs/common";
import { IEventBus, EVENT_BUS } from "@/common";
import {
  UserRegisteredEvent,
  UserLoginEvent,
  UserLogoutEvent,
  UserUpdatedEvent,
  UserSuspendedEvent,
  UserActivatedEvent,
  EmailVerifiedEvent,
  PasswordResetEvent,
  PasswordChangedEvent,
  OtpGeneratedEvent,
  OtpVerifiedEvent,
} from "../interface/event.interface";

@Injectable()
export class AuthEventPublisher {
  constructor(@Inject(EVENT_BUS) private readonly eventBus: IEventBus) {}

  async userRegistered(
    userId: string,
    email: string,
    accountType: string,
    fullName?: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new UserRegisteredEvent(
        userId,
        email,
        accountType,
        fullName,
        correlationId,
      ),
    );
  }

  async userLogin(
    userId: string,
    email: string,
    provider: string,
    ipAddress?: string,
    deviceInfo?: string,
    isNewDevice: boolean = false,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new UserLoginEvent(
        userId,
        email,
        provider,
        ipAddress,
        deviceInfo,
        isNewDevice,
        correlationId,
      ),
    );
  }

  async userLogout(userId: string, sessionId?: string, correlationId?: string) {
    await this.eventBus.publish(
      new UserLogoutEvent(userId, sessionId, correlationId),
    );
  }

  async userUpdated(
    userId: string,
    changes: Record<string, any>,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new UserUpdatedEvent(userId, changes, correlationId),
    );
  }

  async userSuspended(userId: string, reason?: string, correlationId?: string) {
    await this.eventBus.publish(
      new UserSuspendedEvent(userId, reason, correlationId),
    );
  }

  async userActivated(userId: string, correlationId?: string) {
    await this.eventBus.publish(new UserActivatedEvent(userId, correlationId));
  }

  async emailVerified(userId: string, email: string, correlationId?: string) {
    await this.eventBus.publish(
      new EmailVerifiedEvent(userId, email, correlationId),
    );
  }

  async passwordReset(userId: string, email: string, correlationId?: string) {
    await this.eventBus.publish(
      new PasswordResetEvent(userId, email, correlationId),
    );
  }

  async passwordChanged(userId: string, correlationId?: string) {
    await this.eventBus.publish(
      new PasswordChangedEvent(userId, correlationId),
    );
  }

  async otpGenerated(
    userId: string,
    email: string,
    type: string,
    reference: string,
    correlationId?: string,
    code?: string,
  ) {
    await this.eventBus.publish(
      new OtpGeneratedEvent(
        userId,
        email,
        type,
        reference,
        correlationId,
        code,
      ),
    );
  }

  async otpVerified(userId: string, type: string, correlationId?: string) {
    await this.eventBus.publish(
      new OtpVerifiedEvent(userId, type, correlationId),
    );
  }
}
