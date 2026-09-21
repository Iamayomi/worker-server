import { Processor } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName } from "@/common";
import { SendWeeklyAnalyticsSummaryUseCase } from "@/domain/analytics/use-cases/send-weekly-analytics-summary.usecase";
import { BaseQueueProcessor } from "../base-queue.processor";

@Processor(QueueName.ANALYTICS)
export class AnalyticsSummaryProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(
    AnalyticsSummaryProcessor.name,
  );

  constructor(
    private readonly sendWeeklySummary: SendWeeklyAnalyticsSummaryUseCase,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    this.logger.debug("Processing analytics summary job", {
      job_id: job.id,
      name: job.name,
    });

    const result = await this.sendWeeklySummary.execute();

    if (!result.success) {
      throw new Error(result.error?.message ?? "Weekly summary send failed");
    }

    this.logger.debug("Analytics summary job completed", {
      job_id: job.id,
      sent: result.data?.sent,
      failed: result.data?.failed,
    });
  }
}
