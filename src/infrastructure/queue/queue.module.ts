import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "@/config";
import { QueueName } from "@/common";
import { EmailProcessor } from "./email.processor";
import { NotificationProcessor } from "./notification.processor";
import { FileUploadProcessor } from "./file-upload.processor";
import { QueueService } from "./queue.service";
import { PushNotificationService } from "../notification/push-notification.service";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";
import { ResendModule } from "../resend/resend.module";
import { SecurityModule } from "../security/security.module";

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
    BullModule.registerQueue(
      {
        name: QueueName.EMAIL,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: "exponential", delay: 2000 },
        },
      },
      {
        name: QueueName.NOTIFICATION,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: "exponential", delay: 1000 },
        },
      },
      {
        name: QueueName.FILE_UPLOAD,
        defaultJobOptions: {
          attempts: 2,
          backoff: { type: "exponential", delay: 3000 },
        },
      },
    ),
    CloudinaryModule,
    ResendModule,
    SecurityModule,
  ],
  providers: [
    QueueService,
    EmailProcessor,
    NotificationProcessor,
    FileUploadProcessor,
    PushNotificationService,
  ],
  exports: [QueueService],
})
export class QueueModule {}
