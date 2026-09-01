import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobRiskAssessmentData } from "../interface/job-risk.interface";

@Injectable()
export class GetJobRiskUseCase {
  private readonly logger = new StructuredLogger(GetJobRiskUseCase.name);

  constructor(private readonly jobRiskRepo: JobRiskAssessmentRepository) {}

  async execute(jobId: string): Promise<IApiResponse<JobRiskAssessmentData>> {
    try {
      const assessment = await this.jobRiskRepo.findByJobIdDomain(jobId);
      if (!assessment) {
        return ResponseBuilder.error(
          createNotFoundError("Job risk assessment", "jobId"),
        );
      }
      return ResponseBuilder.success(assessment.toJSON());
    } catch (error) {
      this.logger.error("Get job risk failed", error);
      return ResponseBuilder.internalError("Failed to get job risk assessment");
    }
  }
}
