import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobName, QueueName } from "@/common";

const SCHEDULER_ID = "daily-expired-otp-cleanup";

@Injectable()
export class OtpCleanupScheduler implements OnApplicationBootstrap {
  private readonly logger = new StructuredLogger(OtpCleanupScheduler.name);

  constructor(
    @InjectQueue(QueueName.OTP_CLEANUP) private readonly queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const job = await this.queue.upsertJobScheduler(
        SCHEDULER_ID,
        { pattern: "0 3 * * *" },
        {
          name: JobName.CLEANUP_EXPIRED_OTPS,
          data: { retentionDays: 7 },
        },
      );
      this.logger.info("OTP cleanup scheduler registered", {
        scheduler_id: SCHEDULER_ID,
        next_job_id: job.id,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register OTP cleanup scheduler",
        error instanceof Error ? error : new Error("Unknown error"),
      );
    }
  }
}
