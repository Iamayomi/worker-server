import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "@/config";
import { QueueName } from "@/common";
import { FileUploadProcessor } from "./processors/file-upload.processor";
import { InterviewReminderProcessor } from "./processors/interview-reminder.processor";
import { JobExpiryProcessor } from "./processors/job-expiry.processor";
import { JobExpiryScheduler } from "./schedulers/job-expiry.scheduler";
import { QueueService } from "./queue.service";
import { QueueErrorLoggerService } from "./queue-error-logger.service";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";
import { SecurityModule } from "../security/security.module";
import { EventsModule } from "../events/events.module";
import { SubscriptionReminderProcessor } from "./processors/subscription-reminder.processor";
import { SubscriptionReminderScheduler } from "./schedulers/subscription-reminder.scheduler";
import { TrialDowngradeProcessor } from "./processors/trial-downgrade.processor";
import { TrialDowngradeScheduler } from "./schedulers/trial-downgrade.scheduler";
import { OtpCleanupScheduler } from "./schedulers/otp-cleanup.scheduler";
import { OtpCleanupProcessor } from "./processors/otp-cleanup.processor";
import { JobFetcherProcessor } from "./processors/job-fetcher.processor";
import { JobFetcherScheduler } from "./schedulers/job-fetcher.scheduler";

@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService<EnvironmentConfig>) => {
        const cacheConfig = configService.get("cache.redis", { infer: true });
        const uri = cacheConfig?.uri || "redis://localhost:6379";
        return {
          connection: {
            url: uri,
            password: cacheConfig?.password,
            db: cacheConfig?.db || 0,
            ...(uri.startsWith("rediss://")
              ? {
                  tls: {
                    servername: new URL(uri).hostname,
                  },
                }
              : {}),
          },
        };
      },
      inject: [ConfigService],
    }),
    BullModule.registerQueue({
      name: QueueName.FILE_UPLOAD,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 3000 },
      },
    }),
    BullModule.registerQueue({
      name: QueueName.INTERVIEW_REMINDERS,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
    BullModule.registerQueue({
      name: QueueName.JOB_EXPIRY,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
    BullModule.registerQueue({
      name: QueueName.TRIAL_DOWNGRADE,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
    BullModule.registerQueue({
      name: QueueName.ANALYTICS,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
    BullModule.registerQueue({
      name: QueueName.OTP_CLEANUP,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
    BullModule.registerQueue({ name: QueueName.SUBSCRIPTION_REMINDERS }),
    BullModule.registerQueue({
      name: QueueName.JOB_FETCHER,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
    CloudinaryModule,
    SecurityModule,
    EventsModule,
  ],
  providers: [
    QueueService,
    QueueErrorLoggerService,
    FileUploadProcessor,
    InterviewReminderProcessor,
    JobExpiryProcessor,
    JobExpiryScheduler,
    SubscriptionReminderProcessor,
    SubscriptionReminderScheduler,
    TrialDowngradeProcessor,
    TrialDowngradeScheduler,
    OtpCleanupProcessor,
    OtpCleanupScheduler,
    JobFetcherProcessor,
    JobFetcherScheduler,
  ],
  exports: [QueueService],
})
export class QueueModule {}
