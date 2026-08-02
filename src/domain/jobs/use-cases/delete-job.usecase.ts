import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * DeleteJobUseCase
 * Soft-deletes a job owned by the authenticated client.
 */
@Injectable()
export class DeleteJobUseCase {
  private readonly logger = new StructuredLogger(DeleteJobUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<null>> {
    try {
      const profile = await this.clientProfileRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const job = await this.jobRepo.findByIdDomain(data.id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      if (job.clientId !== profile.id) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "You do not have permission to delete this job",
          ),
        );
      }

      await this.jobRepo.softDelete(data.id);

      this.logger.info("Job deleted", { id: data.id });

      return ResponseBuilder.success(null, "Job deleted successfully");
    } catch (error) {
      this.logger.error("Delete job failed", error);
      return ResponseBuilder.internalError("Failed to delete job");
    }
  }
}
