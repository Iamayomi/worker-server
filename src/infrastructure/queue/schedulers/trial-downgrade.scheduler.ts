import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";

const TRIAL_SCHEDULER_ID = "trial-downgrade-every-6-hours";

/**
 * TrialDowngradeScheduler
 * Registers a repeatable (cron) job that periodically downgrades expired
 * subscription trials to the FREE plan.
 */
@Injectable()
export class TrialDowngradeScheduler implements OnApplicationBootstrap {
  private readonly logger = new StructuredLogger(TrialDowngradeScheduler.name);

  constructor(
    @InjectQueue(QueueName.TRIAL_DOWNGRADE) private readonly queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const job = await this.queue.upsertJobScheduler(
        TRIAL_SCHEDULER_ID,
        { pattern: "0 */6 * * *" },
        {
          name: JobName.DOWNGRADE_EXPIRED_TRIALS,
          data: { triggeredBy: "scheduler" },
        },
      );
      this.logger.info("Trial downgrade scheduler registered", {
        jobSchedulerId: TRIAL_SCHEDULER_ID,
        nextJobId: job.id,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register trial downgrade scheduler",
        error instanceof Error ? error : new Error("Unknown error"),
      );
    }
  }
}
