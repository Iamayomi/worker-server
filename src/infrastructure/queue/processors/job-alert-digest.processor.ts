import { Processor } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName } from "@/common";
import { SendJobAlertDigestUseCase } from "@/domain/job-alerts/use-cases/send-job-alert-digest.usecase";
import { BaseQueueProcessor } from "../base-queue.processor";

@Processor(QueueName.JOB_ALERT_DIGEST)
export class JobAlertDigestProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(JobAlertDigestProcessor.name);

  constructor(private readonly sendJobAlertDigest: SendJobAlertDigestUseCase) {
    super();
  }

  async process(job: Job): Promise<void> {
    this.logger.debug("Processing job alert digest job", {
      job_id: job.id,
      name: job.name,
    });

    const result = await this.sendJobAlertDigest.execute();

    if (!result.success) {
      throw new Error(result.error?.message ?? "Job alert digest send failed");
    }

    this.logger.debug("Job alert digest job completed", {
      job_id: job.id,
      attempted: result.data?.attempted,
      sent: result.data?.sent,
      failed: result.data?.failed,
    });
  }
}
