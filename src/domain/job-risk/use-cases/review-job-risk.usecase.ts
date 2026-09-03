import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  JobRiskAssessmentData,
  ReviewJobRiskInput,
} from "../interface/job-risk.interface";

@Injectable()
export class ReviewJobRiskUseCase {
  private readonly logger = new StructuredLogger(ReviewJobRiskUseCase.name);

  constructor(private readonly jobRiskRepo: JobRiskAssessmentRepository) {}

  async execute(
    jobId: string,
    input: ReviewJobRiskInput,
  ): Promise<IApiResponse<JobRiskAssessmentData>> {
    try {
      const existing = await this.jobRiskRepo.findByJobIdDomain(jobId);
      if (!existing) {
        return ResponseBuilder.error(
          createNotFoundError("Job risk assessment", "jobId"),
        );
      }

      const reviewed = existing.review(
        input.reviewedBy,
        input.status,
        input.adminNote,
      );
      const saved = await this.jobRiskRepo.saveDomain(reviewed);

      this.logger.info("Job risk reviewed", {
        jobId,
        status: input.status,
        reviewedBy: input.reviewedBy,
      });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Risk assessment reviewed",
      );
    } catch (error) {
      this.logger.error("Review job risk failed", error);
      return ResponseBuilder.internalError("Failed to review job risk");
    }
  }
}
