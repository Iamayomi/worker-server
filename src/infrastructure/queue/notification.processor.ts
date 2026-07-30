import { Processor, WorkerHost } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { NotificationRepository } from "../database/notification/notification.repository";
import { NotificationStatus } from "../database/notification/notification.entity";
import { ResendService } from "../resend/resend.service";
import { PushNotificationService } from "../notification/push-notification.service";
import { QueueName, EmailTemplateName } from "@/common";

export interface NotificationJobData {
  userId: string;
  type: "email" | "in_app" | "push";
  category: string;
  title: string;
  message: string;
  templateName?: EmailTemplateName;
  templateData?: Record<string, any>;
  email?: string;
  metadata?: Record<string, any>;
}

@Processor(QueueName.NOTIFICATION)
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger(NotificationProcessor.name);

  constructor(
    private readonly notificationRepo: NotificationRepository,
    private readonly resendService: ResendService,
    private readonly pushNotificationService: PushNotificationService,
  ) {
    super();
  }

  async process(job: Job<NotificationJobData>): Promise<void> {
    this.logger.info(`Processing notification job ${job.id}: ${job.data.type}`);

    try {
      // Create notification record
      const notification = await this.notificationRepo.create({
        userId: job.data.userId,
        type: job.data.type as any,
        category: job.data.category as any,
        title: job.data.title,
        message: job.data.message,
        templateName: job.data.templateName,
        metadata: job.data.metadata,
      });

      // Send email if type is email
      if (
        job.data.type === "email" &&
        job.data.email &&
        job.data.templateName
      ) {
        const result = await this.resendService.sendEmail({
          to: job.data.email,
          template: job.data.templateName,
          templateData: job.data.templateData || {},
        });

        await this.notificationRepo.updateStatus(
          notification.id,
          result.success ? NotificationStatus.SENT : NotificationStatus.FAILED,
          result.id,
        );
      } else if (job.data.type === "push") {
        // Push notification — send via push service
        const sent = await this.pushNotificationService.send({
          userId: job.data.userId,
          title: job.data.title,
          body: job.data.message,
          data: job.data.metadata,
        });

        await this.notificationRepo.updateStatus(
          notification.id,
          sent ? NotificationStatus.SENT : NotificationStatus.FAILED,
        );
      } else {
        // In-app notification — mark as sent immediately
        await this.notificationRepo.updateStatus(
          notification.id,
          NotificationStatus.SENT,
        );
      }

      await job.updateProgress(100);

      this.logger.info(`Notification job ${job.id} completed`, {
        notificationId: notification.id,
      });
    } catch (error) {
      this.logger.error(`Notification job ${job.id} failed`, {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    }
  }
}
