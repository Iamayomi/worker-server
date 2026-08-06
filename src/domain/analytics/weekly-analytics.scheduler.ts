import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";

const WEEKLY_CRON = "0 8 * * 1";
const SCHEDULER_ID = "weekly-analytics-summary";

@Injectable()
export class WeeklyAnalyticsScheduler implements OnModuleInit {
  private readonly logger = new StructuredLogger(WeeklyAnalyticsScheduler.name);

  constructor(
    @InjectQueue(QueueName.ANALYTICS) private readonly queue: Queue,
  ) {}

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
