import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import {
  NotificationType,
  NotificationCategory,
} from "../database/notification/notification.entity";
import {
  UploadedFileData,
  QueueName,
  JobName,
  EmailTemplateName,
} from "@/common";
import { FileUploadJobData } from "./file-upload.processor";

@Injectable()
export class QueueService {
  private readonly logger = new StructuredLogger(QueueService.name);

  constructor(
    @InjectQueue(QueueName.EMAIL) private readonly emailQueue: Queue,
    @InjectQueue(QueueName.NOTIFICATION)
    private readonly notificationQueue: Queue,
    @InjectQueue(QueueName.FILE_UPLOAD) private readonly fileUploadQueue: Queue,
  ) {}

  // =====================================
  // EMAIL QUEUE
  // =====================================

  async addEmailJob(
    data: {
      to: string | string[];
      template: EmailTemplateName;
      templateData: Record<string, any>;
      notificationId?: string;
    },
    opts?: { jobId?: string },
  ) {
    const job = await this.emailQueue.add(JobName.SEND_EMAIL, data, {
      priority: 1,
      ...(opts?.jobId ? { jobId: opts.jobId } : {}),
    });

    this.logger.info("Email job added", {
      jobId: job.id,
      template: data.template,
    });
    return job;
  }

  async addBulkEmailJobs(
    jobs: Array<{
      to: string | string[];
      template: EmailTemplateName;
      templateData: Record<string, any>;
    }>,
  ) {
    const bulkJobs = jobs.map(data => ({
      name: JobName.SEND_EMAIL,
      data,
    }));

    const result = await this.emailQueue.addBulk(bulkJobs);
    this.logger.info("Bulk email jobs added", { count: result.length });
    return result;
  }

  // =====================================
  // NOTIFICATION QUEUE
  // =====================================

  async addNotificationJob(data: {
    userId: string;
    type: NotificationType;
    category: NotificationCategory;
    title: string;
    message: string;
    templateName?: EmailTemplateName;
    templateData?: Record<string, any>;
    email?: string;
    metadata?: Record<string, any>;
  }) {
    const job = await this.notificationQueue.add(
      JobName.CREATE_NOTIFICATION,
      data,
      {
        priority: data.type === NotificationType.EMAIL ? 1 : 2,
      },
    );

    this.logger.info("Notification job added", {
      jobId: job.id,
      type: data.type,
      category: data.category,
    });
    return job;
  }

  // =====================================
  // FILE UPLOAD QUEUE
  // =====================================

  async addFileUploadJob(data: {
    file: UploadedFileData;
    folder: string;
    userId: string;
    allowPdf?: boolean;
    allowImage?: boolean;
    maxSizeBytes?: number;
  }): Promise<{ jobId: string }> {
    const jobData: FileUploadJobData = {
      file: data.file,
      folder: data.folder,
      userId: data.userId,
      allowPdf: data.allowPdf,
      allowImage: data.allowImage,
      maxSizeBytes: data.maxSizeBytes,
    };

    const job = await this.fileUploadQueue.add(JobName.UPLOAD_FILE, jobData, {
      priority: 2,
      attempts: 2,
      backoff: { type: "exponential", delay: 3000 },
    });

    this.logger.info("File upload job added", {
      jobId: job.id,
      fileName: data.file.originalname,
      folder: data.folder,
    });

    return { jobId: job.id };
  }

  // =====================================
  // QUEUE STATS
  // =====================================

  async getQueueStats() {
    const [emailWaiting, emailActive, emailCompleted, emailFailed] =
      await Promise.all([
        this.emailQueue.getWaitingCount(),
        this.emailQueue.getActiveCount(),
        this.emailQueue.getCompletedCount(),
        this.emailQueue.getFailedCount(),
      ]);

    const [notifWaiting, notifActive, notifCompleted, notifFailed] =
      await Promise.all([
        this.notificationQueue.getWaitingCount(),
        this.notificationQueue.getActiveCount(),
        this.notificationQueue.getCompletedCount(),
        this.notificationQueue.getFailedCount(),
      ]);

    const [uploadWaiting, uploadActive, uploadCompleted, uploadFailed] =
      await Promise.all([
        this.fileUploadQueue.getWaitingCount(),
        this.fileUploadQueue.getActiveCount(),
        this.fileUploadQueue.getCompletedCount(),
        this.fileUploadQueue.getFailedCount(),
      ]);

    return {
      email: {
        waiting: emailWaiting,
        active: emailActive,
        completed: emailCompleted,
        failed: emailFailed,
      },
      notification: {
        waiting: notifWaiting,
        active: notifActive,
        completed: notifCompleted,
        failed: notifFailed,
      },
      fileUpload: {
        waiting: uploadWaiting,
        active: uploadActive,
        completed: uploadCompleted,
        failed: uploadFailed,
      },
    };
  }

  async cleanQueues() {
    await this.emailQueue.clean(0, 100, "completed");
    await this.emailQueue.clean(0, 100, "failed");
    await this.notificationQueue.clean(0, 100, "completed");
    await this.notificationQueue.clean(0, 100, "failed");
    await this.fileUploadQueue.clean(0, 100, "completed");
    await this.fileUploadQueue.clean(0, 100, "failed");
  }
}
