import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AdminJobDetailData } from "../interface/job.interface";

/**
 * GetJobAdminUseCase
 * Retrieves a single job for admin views regardless of status.
 */
@Injectable()
export class GetJobAdminUseCase {
  private readonly logger = new StructuredLogger(GetJobAdminUseCase.name);

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(data: {
    id: string;
  }): Promise<IApiResponse<AdminJobDetailData>> {
    try {
      const job = await this.jobRepo.findAdminJobById(data.id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      return ResponseBuilder.success(job, "Job retrieved successfully");
    } catch (error) {
      this.logger.error("Get admin job failed", error);
      return ResponseBuilder.internalError("Failed to retrieve job");
    }
  }
}
