import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobAlertRepository } from "@/infrastructure/database/job-alerts/job-alert.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListJobAlertsData } from "../interface/job-alert.interface";

@Injectable()
export class ListJobAlertsUseCase {
  private readonly logger = new StructuredLogger(ListJobAlertsUseCase.name);

  constructor(private readonly jobAlertRepo: JobAlertRepository) {}

  async execute(userId: string): Promise<IApiResponse<ListJobAlertsData>> {
    try {
      const alerts = await this.jobAlertRepo.findByUserId(userId);
      return ResponseBuilder.success({
        alerts: alerts.map(alert => alert.toJSON()),
      });
    } catch (error) {
      this.logger.error("List job alerts failed", error);
      return ResponseBuilder.internalError("Failed to list job alerts");
    }
  }
}
