import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobRiskStatsData } from "../interface/job-risk.interface";

@Injectable()
export class GetRiskStatsUseCase {
  private readonly logger = new StructuredLogger(GetRiskStatsUseCase.name);

  constructor(private readonly jobRiskRepo: JobRiskAssessmentRepository) {}

  async execute(): Promise<IApiResponse<JobRiskStatsData>> {
    try {
      const [byStatus, byRiskLevel] = await Promise.all([
        this.jobRiskRepo.countByStatus(),
        this.jobRiskRepo.countByRiskLevel(),
      ]);
      return ResponseBuilder.success({ byStatus, byRiskLevel });
    } catch (error) {
      this.logger.error("Get risk stats failed", error);
      return ResponseBuilder.internalError("Failed to get risk stats");
    }
  }
}
