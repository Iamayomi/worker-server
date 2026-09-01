import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListFlaggedJobsData } from "../interface/job-risk.interface";

@Injectable()
export class ListFlaggedJobsUseCase {
  private readonly logger = new StructuredLogger(ListFlaggedJobsUseCase.name);

  constructor(private readonly jobRiskRepo: JobRiskAssessmentRepository) {}

  async execute(
    page = 1,
    limit = 20,
  ): Promise<IApiResponse<ListFlaggedJobsData>> {
    try {
      const { items, total } = await this.jobRiskRepo.listFlagged(page, limit);
      return ResponseBuilder.success({
        assessments: items.map(a => a.toJSON()),
        total,
      });
    } catch (error) {
      this.logger.error("List flagged jobs failed", error);
      return ResponseBuilder.internalError("Failed to list flagged jobs");
    }
  }
}
