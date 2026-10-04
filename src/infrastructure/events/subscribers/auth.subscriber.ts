import { Injectable, OnModuleInit } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EventName } from "@/common/enums/event.enum";
import { NotificationCategory } from "@/common";
import { NotificationPreferenceRepository } from "@/infrastructure/database/notification-preference/notification-preference.repository";
import {
  resolvePreferences,
  isChannelEnabled,
} from "@/common/interface/notification-preference.interface";
import { EventBus } from "../event-bus";
import { EmailHandler } from "../handlers/email.handler";
import { NotificationHandler } from "../handlers/notification.handler";
import {
  UserRegisteredEvent,
  UserLoginEvent,
  UserSuspendedEvent,
  UserActivatedEvent,
  EmailVerifiedEvent,
  PasswordResetEvent,
  OtpGeneratedEvent,
} from "../interface/event.interface";

@Injectable()
export class AuthSubscriber implements OnModuleInit {
  private readonly logger = new StructuredLogger(AuthSubscriber.name);

  constructor(
    private readonly eventBus: EventBus,
    private readonly emailHandler: EmailHandler,
    private readonly notificationHandler: NotificationHandler,
    private readonly preferenceRepo: NotificationPreferenceRepository,
  ) {}

  private async isEmailEnabledForUser(
    userId: string,
    category: NotificationCategory,
  ): Promise<boolean> {
    const existing = await this.preferenceRepo.findByUserId(userId);
    return isChannelEnabled(
      resolvePreferences(existing?.preferences),
      category,
      "email",
    );
  }

  onModuleInit(): void {
    this.eventBus.on(EventName.USER_LOGIN, (event: UserLoginEvent) =>
      this.handleUserLogin(event),
    );
    this.eventBus.on(EventName.USER_REGISTERED, (event: UserRegisteredEvent) =>
      this.handleUserRegistered(event),
    );
    this.eventBus.on(EventName.OTP_GENERATED, (event: OtpGeneratedEvent) =>
      this.handleOtpGenerated(event),
    );
    this.eventBus.on(EventName.USER_SUSPENDED, (event: UserSuspendedEvent) =>
      this.handleUserSuspended(event),
    );
    this.eventBus.on(EventName.USER_ACTIVATED, (event: UserActivatedEvent) =>
      this.handleUserActivated(event),
    );
    this.eventBus.on(
      EventName.AUTH_EMAIL_VERIFIED,
      (event: EmailVerifiedEvent) => this.handleEmailVerified(event),
    );
    this.eventBus.on(
      EventName.AUTH_PASSWORD_RESET,
      (event: PasswordResetEvent) => this.handlePasswordReset(event),
    );
  }

  async handleUserLogin(event: UserLoginEvent) {
    this.logger.info("Handling user.login", {
      user_id: event.userId,
      is_new_device: event.isNewDevice,
    });

    if (event.isNewDevice) {
      await this.notificationHandler.createInAppNotification({
        userId: event.userId,
        category: NotificationCategory.AUTH,
        title: "New Device Login",
        message: `A login was detected from a new device (${event.deviceInfo || "Unknown"}). If this wasn't you, please change your password immediately.`,
      });

      if (
        await this.isEmailEnabledForUser(
          event.userId,
          NotificationCategory.AUTH,
        )
      ) {
        await this.emailHandler.sendNewDeviceLoginEmail(
          event.email,
          "",
          event.deviceInfo || "Unknown device",
          event.ipAddress || "Unknown",
        );
      }
    }
  }

  async handleUserRegistered(event: UserRegisteredEvent) {
    this.logger.info("Handling user.registered", { user_id: event.userId });

    if (
      await this.isEmailEnabledForUser(event.userId, NotificationCategory.AUTH)
    ) {
      await this.emailHandler.sendWelcomeEmail(
        event.email,
        event.accountType,
        event.fullName,
      );
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.AUTH,
      title: "Welcome to Wokka!",
      message:
        "Your account has been created. Complete your profile to get started.",
    });
  }

  async handleOtpGenerated(event: OtpGeneratedEvent) {
    this.logger.info("Handling otp.generated", {
      user_id: event.userId,
      type: event.type,
    });

    if (!event.code) {
      this.logger.warn("OTP email skipped because event has no code", {
        user_id: event.userId,
        type: event.type,
        reference: event.reference,
      });
      return;
    }

    if (event.type === "password_reset") {
      await this.emailHandler.sendPasswordResetEmail(event.email, event.code);
      return;
    }

    if (event.type === "invitation") {
      await this.emailHandler.sendTeamInvitationEmail(event.email, event.code);
      return;
    }

    await this.emailHandler.sendVerificationEmail(event.email, event.code);
  }

  async handleUserSuspended(event: UserSuspendedEvent) {
    this.logger.info("Handling user.suspended", { user_id: event.userId });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.SYSTEM,
      title: "Account Suspended",
      message: event.reason
        ? `Your account has been suspended. Reason: ${event.reason}`
        : "Your account has been suspended. Please contact support.",
    });
  }

  async handleUserActivated(event: UserActivatedEvent) {
    this.logger.info("Handling user.activated", { user_id: event.userId });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.SYSTEM,
      title: "Account Activated",
      message: "Your account has been activated. Welcome back!",
    });
  }

  async handleEmailVerified(event: EmailVerifiedEvent) {
    this.logger.info("Handling auth.email.verified", { user_id: event.userId });

    if (
      await this.isEmailEnabledForUser(event.userId, NotificationCategory.AUTH)
    ) {
      await this.emailHandler.sendWelcomeEmail(event.email);
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.AUTH,
      title: "Email Verified",
      message: "Your email address has been verified successfully.",
    });
  }

  async handlePasswordReset(event: PasswordResetEvent) {
    this.logger.info("Handling auth.password.reset", { user_id: event.userId });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.AUTH,
      title: "Password Changed",
      message: "Your password has been changed successfully.",
    });
  }
}
