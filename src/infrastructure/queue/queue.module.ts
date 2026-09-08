import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "@/config";
import { QueueName } from "@/common";
import { FileUploadProcessor } from "./file-upload.processor";
import { InterviewReminderProcessor } from "./interview-reminder.processor";
import { JobExpiryProcessor } from "./job-expiry.processor";
import { JobExpiryScheduler } from "./job-expiry.scheduler";
import { TrialDowngradeProcessor } from "./trial-downgrade.processor";
import { TrialDowngradeScheduler } from "./trial-downgrade.scheduler";
import { QueueService } from "./queue.service";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";
import { SecurityModule } from "../security/security.module";
import { SubscriptionReminderProcessor } from "./subscription-reminder.processor";
import { SubscriptionReminderScheduler } from "./subscription-reminder.scheduler";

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
    BullModule.registerQueue({ name: QueueName.SUBSCRIPTION_REMINDERS }),
    CloudinaryModule,
    SecurityModule,
  ],
  providers: [
    QueueService,
    FileUploadProcessor,
    InterviewReminderProcessor,
    JobExpiryProcessor,
    JobExpiryScheduler,
    TrialDowngradeProcessor,
    TrialDowngradeScheduler,
    SubscriptionReminderProcessor,
    SubscriptionReminderScheduler,
  ],
  exports: [QueueService],
})
export class QueueModule {}
