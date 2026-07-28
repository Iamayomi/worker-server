import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EventName } from "@/common/enums/event.enum";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { EmailHandler } from "../handlers/email.handler";
import { NotificationHandler } from "../handlers/notification.handler";
import {
  UserRegisteredEvent,
  UserLoginEvent,
  UserSuspendedEvent,
  UserActivatedEvent,
  EmailVerifiedEvent,
  PasswordResetEvent,
} from "../event.interface";

@Injectable()
export class AuthSubscriber {
  private readonly logger = new StructuredLogger(AuthSubscriber.name);

  constructor(
    private readonly emailHandler: EmailHandler,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  @OnEvent(EventName.USER_LOGIN)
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

      await this.emailHandler.sendNewDeviceLoginEmail(
        event.email,
        "",
        event.deviceInfo || "Unknown device",
        event.ipAddress || "Unknown",
      );
    }
  }

  @OnEvent(EventName.USER_REGISTERED)
  async handleUserRegistered(event: UserRegisteredEvent) {
    this.logger.info("Handling user.registered", { user_id: event.userId });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.AUTH,
      title: "Welcome to Worker!",
      message:
        "Your account has been created. Complete your profile to get started.",
    });
  }

  @OnEvent(EventName.USER_SUSPENDED)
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

  @OnEvent(EventName.USER_ACTIVATED)
  async handleUserActivated(event: UserActivatedEvent) {
    this.logger.info("Handling user.activated", { user_id: event.userId });

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.SYSTEM,
      title: "Account Activated",
      message: "Your account has been activated. Welcome back!",
    });
  }

  @OnEvent(EventName.AUTH_EMAIL_VERIFIED)
  async handleEmailVerified(event: EmailVerifiedEvent) {
    this.logger.info("Handling auth.email.verified", { user_id: event.userId });

    await this.emailHandler.sendWelcomeEmail(event.email);

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.AUTH,
      title: "Email Verified",
      message: "Your email address has been verified successfully.",
    });
  }

  @OnEvent(EventName.AUTH_PASSWORD_RESET)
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
