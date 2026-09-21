import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobRiskAssessmentData } from "../interface/job-risk.interface";
import { JobRiskPolicy } from "../policies/job-risk-policy";

@Injectable()
export class RecheckJobRiskUseCase {
  private readonly logger = new StructuredLogger(RecheckJobRiskUseCase.name);

  constructor(
    private readonly jobRiskRepo: JobRiskAssessmentRepository,
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRiskPolicy: JobRiskPolicy,
  ) {}

  async execute(jobId: string): Promise<IApiResponse<JobRiskAssessmentData>> {
    try {
      const job = await this.jobRepo.findByIdDomain(jobId);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      const snapshot = job.snapshot();
      const profile = await this.clientProfileRepo.findByUserId(
        snapshot.client_id,
      );
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Client profile", "userId"),
        );
      }

      const assessment = await this.jobRiskPolicy.assessJob(job, profile);

      this.logger.info("Job risk rechecked", { jobId });

      return ResponseBuilder.success(
        assessment.toJSON(),
        "Risk assessment rechecked",
      );
    } catch (error) {
      this.logger.error("Recheck job risk failed", error);
      return ResponseBuilder.internalError("Failed to recheck job risk");
    }
  }
}
