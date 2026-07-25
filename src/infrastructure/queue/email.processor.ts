import { Processor, WorkerHost } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { ResendService } from "../resend/resend.service";
import { QueueName, EmailTemplateName } from "@/common";

export interface EmailJobData {
  to: string | string[];
  template: EmailTemplateName;
  templateData: Record<string, any>;
  notificationId?: string;
}

@Processor(QueueName.EMAIL)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger(EmailProcessor.name);

  constructor(private readonly resendService: ResendService) {
    super();
  }

  async process(
    job: Job<EmailJobData>,
  ): Promise<{ id: string; success: boolean }> {
    this.logger.info(`Processing email job ${job.id}: ${job.data.template}`);

    try {
      const result = await this.resendService.sendEmail({
        to: job.data.to,
        template: job.data.template,
        templateData: job.data.templateData,
      });

      await job.updateProgress(100);

      this.logger.info(`Email job ${job.id} completed`, {
        id: result.id,
        success: result.success,
      });

      return result;
    } catch (error) {
      this.logger.error(`Email job ${job.id} failed`, {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    }
  }
}
