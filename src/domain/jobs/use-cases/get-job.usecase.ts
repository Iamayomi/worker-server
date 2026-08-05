import { Injectable } from "@nestjs/common";
import { JobStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData } from "../interface/job.interface";

/**
 * GetJobUseCase
 * Retrieves a single published job by ID. Public endpoint.
 * Non-published jobs are only returned to the client that owns them.
 */
@Injectable()
export class GetJobUseCase {
  private readonly logger = new StructuredLogger(GetJobUseCase.name);

  constructor(
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
  ) {}

  async execute(data: { id: string; userId?: string }): Promise<IApiResponse<JobData>> {
    try {
      const job = await this.jobRepo.findJobDataById(data.id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      if (job.status === JobStatus.PUBLISHED) {
        return ResponseBuilder.success(job, "Job retrieved successfully");
      }

      const profile = data.userId
        ? await this.clientProfileRepo.findByUserId(data.userId)
        : null;
      if (profile?.id && profile.id === job.clientProfileId) {
        return ResponseBuilder.success(job, "Job retrieved successfully");
      }

      return ResponseBuilder.error(createNotFoundError("Job", "id"));
    } catch (error) {
      this.logger.error("Get job failed", error);
      return ResponseBuilder.internalError("Failed to retrieve job");
    }
  }
}
