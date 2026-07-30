import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * DeleteJobUseCase
 * Deletes a job listing owned by the client
 * Validates ownership before soft-deleting via JobRepository
 */
@Injectable()
export class DeleteJobUseCase {
  private readonly logger = new StructuredLogger(DeleteJobUseCase.name);

  constructor(
    private readonly clientRepo: ClientRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<{ success: boolean }>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const job = await this.jobRepo.findByIdDomain(data.id);
      if (!job || job.clientId !== profile.id) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      await this.jobRepo.delete(data.id);

      this.logger.info("Job deleted", { id: data.id });

      return ResponseBuilder.success(null, "Job deleted successfully");
    } catch (error) {
      this.logger.error("Delete job failed", error);
      return ResponseBuilder.internalError("Failed to delete job");
    }
  }
}
