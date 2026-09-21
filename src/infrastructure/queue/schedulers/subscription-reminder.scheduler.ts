import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobName, QueueName } from "@/common";

const SUBSCRIPTION_REMINDER_SCHEDULER_ID =
  "subscription-renewal-reminders-daily";

/**
 * SubscriptionReminderScheduler
 * Registers a repeatable (cron) job that emails subscribers whose
 * subscription renews within the next 3 days.
 */
@Injectable()
export class SubscriptionReminderScheduler implements OnApplicationBootstrap {
  private readonly logger = new StructuredLogger(
    SubscriptionReminderScheduler.name,
  );

  constructor(
    @InjectQueue(QueueName.SUBSCRIPTION_REMINDERS)
    private readonly queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const job = await this.queue.upsertJobScheduler(
        SUBSCRIPTION_REMINDER_SCHEDULER_ID,
        { pattern: "0 9 * * *" },
        {
          name: JobName.SEND_SUBSCRIPTION_RENEWAL_REMINDERS,
          data: { triggeredBy: "scheduler" },
        },
      );
      this.logger.info("Subscription reminder scheduler registered", {
        jobSchedulerId: SUBSCRIPTION_REMINDER_SCHEDULER_ID,
        nextJobId: job.id,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register subscription reminder scheduler",
        error instanceof Error ? error : new Error("Unknown error"),
      );
    }
  }
}
