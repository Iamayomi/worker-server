import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "@/config";
import { QueueName } from "@/common";
import { FileUploadProcessor } from "./file-upload.processor";
import { QueueService } from "./queue.service";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";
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
    BullModule.registerQueue({
      name: QueueName.FILE_UPLOAD,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: "exponential", delay: 3000 },
      },
    }),
    CloudinaryModule,
    SecurityModule,
  ],
  providers: [QueueService, FileUploadProcessor],
  exports: [QueueService],
})
export class QueueModule {}
