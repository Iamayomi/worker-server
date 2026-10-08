import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";

const JOB_SCHEDULER_ID = "job-fetcher-daily";

@Injectable()
export class JobFetcherScheduler implements OnApplicationBootstrap {
  private readonly logger = new StructuredLogger(JobFetcherScheduler.name);

  constructor(
    @InjectQueue(QueueName.JOB_FETCHER) private readonly queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.queue.upsertJobScheduler(
        JOB_SCHEDULER_ID,
        { pattern: "0 */6 * * *" },
        {
          name: JobName.FETCH_EXTERNAL_JOBS,
          data: { triggeredBy: "scheduler" },
        },
      );
      this.logger.info("Job fetcher scheduler registered");
    } catch (error) {
      this.logger.error(
        "Failed to register job fetcher scheduler",
        error instanceof Error ? error : new Error("Unknown error"),
      );
    }
  }
}
