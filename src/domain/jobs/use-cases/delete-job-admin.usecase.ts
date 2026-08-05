import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * DeleteJobAdminUseCase
 * Soft-deletes any job listing regardless of owner for admin views.
 */
@Injectable()
export class DeleteJobAdminUseCase {
  private readonly logger = new StructuredLogger(DeleteJobAdminUseCase.name);

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(data: { id: string }): Promise<IApiResponse<null>> {
    try {
      const job = await this.jobRepo.findById(data.id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      await this.jobRepo.softDelete(data.id);

      this.logger.info("Job deleted by admin", { id: data.id });

      return ResponseBuilder.success(null, "Job deleted successfully");
    } catch (error) {
      this.logger.error("Admin delete job failed", error);
      return ResponseBuilder.internalError("Failed to delete job");
    }
  }
}
