import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { QueueService } from "@/infrastructure/queue/queue.service";
import {
  NotificationType,
  NotificationCategory,
} from "@/infrastructure/database/notification/notification.entity";

@Injectable()
export class NotificationHandler {
  private readonly logger = new StructuredLogger(NotificationHandler.name);

  constructor(private readonly queueService: QueueService) {}

  async createInAppNotification(data: {
    userId: string;
    category: NotificationCategory;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  }) {
    this.logger.info("Creating in-app notification", {
      userId: data.userId,
      category: data.category,
    });

    await this.queueService.addNotificationJob({
      userId: data.userId,
      type: NotificationType.IN_APP,
      category: data.category,
      title: data.title,
      message: data.message,
      metadata: data.metadata,
    });
  }

  async createPushNotification(data: {
    userId: string;
    category: NotificationCategory;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  }) {
    this.logger.info("Creating push notification", {
      userId: data.userId,
      category: data.category,
    });

    await this.queueService.addNotificationJob({
      userId: data.userId,
      type: NotificationType.PUSH,
      category: data.category,
      title: data.title,
      message: data.message,
      metadata: data.metadata,
    });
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
    this.logger.info("Creating email notification", {
      userId: data.userId,
      category: data.category,
    });

    await this.queueService.addNotificationJob({
      userId: data.userId,
      type: NotificationType.EMAIL,
      category: data.category,
      title: data.title,
      message: data.message,
      email: data.email,
      templateName: data.templateName as any,
      templateData: data.templateData,
    });
  }
}
