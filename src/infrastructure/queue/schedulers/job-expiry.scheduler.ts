import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";

const JOB_SCHEDULER_ID = "job-expiry-every-10-minutes";

/**
 * JobExpiryScheduler
 * Registers a repeatable (cron) job that periodically runs the overdue-job
 * expiry cleanup. Using BullMQ's repeatable schedulers instead of invoking the
 * expiry on the read path keeps the public request handler free of a
 * full-table UPDATE.
 */
@Injectable()
export class JobExpiryScheduler implements OnApplicationBootstrap {
  private readonly logger = new StructuredLogger(JobExpiryScheduler.name);

  constructor(
    @InjectQueue(QueueName.JOB_EXPIRY) private readonly queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const job = await this.queue.upsertJobScheduler(
        JOB_SCHEDULER_ID,
        { pattern: "*/10 * * * *" },
        {
          name: JobName.EXPIRE_OVERDUE_JOBS,
          data: { triggeredBy: "scheduler" },
        },
      );
      this.logger.info("Job expiry scheduler registered", {
        jobSchedulerId: JOB_SCHEDULER_ID,
        nextJobId: job.id,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register job expiry scheduler",
        error instanceof Error ? error : new Error("Unknown error"),
      );
    }
  }
}
