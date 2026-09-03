import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertRepository } from "@/infrastructure/database/job-alerts/job-alert.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DeleteJobAlertUseCase {
  private readonly logger = new StructuredLogger(DeleteJobAlertUseCase.name);

  constructor(private readonly jobAlertRepo: JobAlertRepository) {}

  async execute(
    alertId: string,
    userId: string,
  ): Promise<IApiResponse<{ deleted: boolean }>> {
    try {
      const existing = await this.jobAlertRepo.findByIdAndUser(alertId, userId);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Job alert", "id"));
      }

      await this.jobAlertRepo.deleteById(alertId);
      return ResponseBuilder.success({ deleted: true }, "Job alert deleted");
    } catch (error) {
      this.logger.error("Delete job alert failed", error);
      return ResponseBuilder.internalError("Failed to delete job alert");
    }
  }
}
