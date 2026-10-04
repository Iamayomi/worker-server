import { Processor } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobName, QueueName } from "@/common";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { BaseQueueProcessor } from "../base-queue.processor";

interface OtpCleanupJobData {
  retentionDays?: number;
}

const DEFAULT_RETENTION_DAYS = 7;

@Processor(QueueName.OTP_CLEANUP)
export class OtpCleanupProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(OtpCleanupProcessor.name);

  constructor(private readonly otpRepo: OtpRepository) {
    super();
  }

  async process(job: Job<OtpCleanupJobData>): Promise<void> {
    if (job.name !== JobName.CLEANUP_EXPIRED_OTPS) return;

    const retentionDays = Math.max(
      0,
      job.data.retentionDays ?? DEFAULT_RETENTION_DAYS,
    );
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

    try {
      const deleted = await this.otpRepo.deleteExpiredBefore(cutoff);
      this.logger.info("Expired OTP cleanup completed", {
        deleted,
        retention_days: retentionDays,
      });
    } catch (error) {
      this.logger.error(
        "Expired OTP cleanup failed",
        error instanceof Error ? error : new Error("Unknown error"),
      );
      throw error;
    }
  }
}
