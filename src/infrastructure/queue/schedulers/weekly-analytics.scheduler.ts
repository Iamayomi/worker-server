import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";
import {
  isTransientRedisError,
  redisErrorCode,
} from "@/common/utils/redis-error.util";

const WEEKLY_CRON = "0 8 * * 1";
const SCHEDULER_ID = "weekly-analytics-summary";

@Injectable()
export class WeeklyAnalyticsScheduler implements OnModuleInit {
  private readonly logger = new StructuredLogger(WeeklyAnalyticsScheduler.name);

  constructor(
    @InjectQueue(QueueName.ANALYTICS) private readonly queue: Queue,
  ) {
    this.queue.on("error", error => {
      const err = error instanceof Error ? error : new Error(String(error));
      if (isTransientRedisError(err)) {
        this.logger.debug("Analytics queue transient connection error", {
          code: redisErrorCode(err),
          message: err.message,
        });
        return;
      }
      this.logger.error("Analytics queue connection error", err);
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.queue.upsertJobScheduler(
        SCHEDULER_ID,
        { pattern: WEEKLY_CRON },
        { name: JobName.WEEKLY_ANALYTICS_SUMMARY, data: {} },
      );
      this.logger.info("Weekly analytics summary scheduler registered", {
        pattern: WEEKLY_CRON,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register weekly analytics summary scheduler",
        error,
      );
    }
  }
}
