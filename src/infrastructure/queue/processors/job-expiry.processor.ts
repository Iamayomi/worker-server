import { Processor } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { QueueName } from "@/common";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { JobExpiryJobData } from "../interface/job-expiry.interface";
import { BaseQueueProcessor } from "../base-queue.processor";

/**
 * JobExpiryProcessor
 * Periodically flips `published` jobs whose `expires_at` has passed to
 * `expired`. This removes the full-table expiry UPDATE from the public read
 * path — the read filter already excludes expired jobs, so this job only does
 * eventual-consistency cleanup off the hot request path.
 *
 * Externally fetched jobs (`source IS NOT NULL`) are hard-deleted instead of
 * being kept as expired rows; Wokka-posted jobs are never deleted.
 *
 * The job is idempotent: running it multiple times simply finds no further
 * rows to update.
 */
@Processor(QueueName.JOB_EXPIRY)
export class JobExpiryProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(JobExpiryProcessor.name);

  constructor(private readonly jobRepo: JobRepository) {
    super();
  }

  async process(job: Job<JobExpiryJobData>): Promise<void> {
    try {
      const affected = await this.jobRepo.expireOverdue();
      if (affected > 0) {
        this.logger.info("Expired overdue jobs", {
          jobId: job.id,
          affected,
        });
      }

      const deletedExternal = await this.jobRepo.deleteExpiredExternal();
      if (deletedExternal > 0) {
        this.logger.info("Deleted expired external jobs", {
          jobId: job.id,
          deleted: deletedExternal,
        });
      }
    } catch (error) {
      this.logger.error(
        "Job expiry background job failed",
        error instanceof Error ? error : new Error("Unknown error"),
      );
      throw error;
    }
  }
}
