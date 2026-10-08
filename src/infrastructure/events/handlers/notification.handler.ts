import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { NotificationRepository } from "@/infrastructure/database/notification/notification.repository";
import { NotificationPreferenceRepository } from "@/infrastructure/database/notification-preference/notification-preference.repository";
import {
  NotificationType,
  NotificationStatus,
  NotificationCategory,
} from "@/common";
import {
  resolvePreferences,
  isChannelEnabled,
  NotificationChannel,
} from "@/common/interface/notification-preference.interface";
import { ResendService } from "@/infrastructure/resend/resend.service";
import { FirebaseService } from "@/infrastructure/firebase/firebase.service";

@Injectable()
export class NotificationHandler {
  private readonly logger = new StructuredLogger(NotificationHandler.name);

  constructor(
    private readonly notificationRepo: NotificationRepository,
    private readonly preferenceRepo: NotificationPreferenceRepository,
    private readonly resendService: ResendService,
    private readonly firebaseService: FirebaseService,
  ) {}

  private async isChannelEnabledForUser(
    userId: string,
    category: NotificationCategory,
    channel: NotificationChannel,
  ): Promise<boolean> {
    const existing = await this.preferenceRepo.findByUserId(userId);
    return isChannelEnabled(
      resolvePreferences(existing?.preferences),
      category,
      channel,
    );
  }

  async createInAppNotification(data: {
    userId: string;
    category: NotificationCategory;
    title: string;
    message: string;
    metadata?: Record<string, any>;
    senderId?: string;
  }) {
    if (
      !(await this.isChannelEnabledForUser(data.userId, data.category, "inApp"))
    ) {
      this.logger.info("In-app notification skipped (user preference)", {
        userId: data.userId,
        category: data.category,
      });
      return;
    }

    this.logger.info("Creating in-app notification", {
      userId: data.userId,
      category: data.category,
    });

    const notification = await this.notificationRepo.create({
      user_id: data.userId,
      type: NotificationType.IN_APP,
      category: data.category,
      title: data.title,
      message: data.message,
      metadata: data.metadata,
      sender_id: data.senderId ?? null,
    });

    this.logger.info("In-app notification created", {
      notificationId: notification.id,
      userId: data.userId,
    });
  }

  async createPushNotification(data: {
    userId: string;
    category: NotificationCategory;
    title: string;
    message: string;
    metadata?: Record<string, any>;
    senderId?: string;
  }) {
    if (
      !(await this.isChannelEnabledForUser(data.userId, data.category, "push"))
    ) {
      this.logger.info("Push notification skipped (user preference)", {
        userId: data.userId,
        category: data.category,
      });
      return;
    }

    this.logger.info("Creating push notification", {
      userId: data.userId,
      category: data.category,
    });

    const notification = await this.notificationRepo.create({
      user_id: data.userId,
      type: NotificationType.PUSH,
      category: data.category,
      title: data.title,
      message: data.message,
      metadata: data.metadata,
      sender_id: data.senderId ?? null,
    });

    const sent = await this.firebaseService.send({
      userId: data.userId,
      title: data.title,
      body: data.message,
      data: data.metadata,
    });

    await this.notificationRepo.updateStatus(
      notification.id,
      sent ? NotificationStatus.SENT : NotificationStatus.FAILED,
    );
  }

  async createEmailNotification(data: {
    userId: string;
    email: string;
    category: NotificationCategory;
    title: string;
    message: string;
    templateName: string;
    templateData: Record<string, any>;
  }) {
    if (
      !(await this.isChannelEnabledForUser(data.userId, data.category, "email"))
    ) {
      this.logger.info("Email notification skipped (user preference)", {
        userId: data.userId,
        category: data.category,
      });
      return;
    }

    this.logger.info("Creating email notification", {
      userId: data.userId,
      category: data.category,
    });

    const notification = await this.notificationRepo.create({
      user_id: data.userId,
      type: NotificationType.EMAIL,
      category: data.category,
      title: data.title,
      message: data.message,
      template_name: data.templateName,
      metadata: data.templateData,
    });

    const result = await this.resendService.sendEmail({
      to: data.email,
      template: data.templateName,
      templateData: data.templateData,
    });

    await this.notificationRepo.updateStatus(
      notification.id,
      result.success ? NotificationStatus.SENT : NotificationStatus.FAILED,
      result.id,
    );
  }
}
