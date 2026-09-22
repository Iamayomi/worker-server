import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";
import {
  isTransientRedisError,
  redisErrorCode,
} from "@/common/utils/redis-error.util";

const DAILY_CRON = "0 9 * * *";
const SCHEDULER_ID = "daily-job-alert-digest";

@Injectable()
export class JobAlertDigestScheduler implements OnModuleInit {
  private readonly logger = new StructuredLogger(JobAlertDigestScheduler.name);

  constructor(
    @InjectQueue(QueueName.JOB_ALERT_DIGEST) private readonly queue: Queue,
  ) {
    this.queue.on("error", error => {
      const err = error instanceof Error ? error : new Error(String(error));
      if (isTransientRedisError(err)) {
        this.logger.debug("Job alert digest queue transient connection error", {
          code: redisErrorCode(err),
          message: err.message,
        });
        return;
      }
      this.logger.error("Job alert digest queue connection error", err);
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.queue.upsertJobScheduler(
        SCHEDULER_ID,
        { pattern: DAILY_CRON },
        { name: JobName.DAILY_JOB_ALERT_DIGEST, data: {} },
      );
      this.logger.info("Daily job alert digest scheduler registered", {
        pattern: DAILY_CRON,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register daily job alert digest scheduler",
        error,
      );
    }
  }
}
