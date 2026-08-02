import { Injectable } from "@nestjs/common";
import { JobStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData } from "../interface/job.interface";

/**
 * GetJobUseCase
 * Retrieves a single published job by ID. Public endpoint.
 */
@Injectable()
export class GetJobUseCase {
  private readonly logger = new StructuredLogger(GetJobUseCase.name);

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(data: { id: string }): Promise<IApiResponse<JobData>> {
    try {
      const job = await this.jobRepo.findJobDataById(data.id);
      if (!job || job.status !== JobStatus.PUBLISHED) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      return ResponseBuilder.success(job, "Job retrieved successfully");
    } catch (error) {
      this.logger.error("Get job failed", error);
      return ResponseBuilder.internalError("Failed to retrieve job");
    }
  }
}
