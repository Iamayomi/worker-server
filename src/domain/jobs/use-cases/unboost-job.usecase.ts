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
import { JobData } from "../interface/job.interface";

/**
 * UnboostJobUseCase
 * Removes the boost pin from a client-owned job. No plan gate — owners can
 * always unboost.
 */
@Injectable()
export class UnboostJobUseCase {
  private readonly logger = new StructuredLogger(UnboostJobUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<JobData>> {
    try {
      const { id, userId } = data;

      const profile = await this.clientProfileRepo.findByUserId(userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const job = await this.jobRepo.findByIdDomain(id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      if (job.clientId !== profile.id) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "You do not have permission to unboost this job",
          ),
        );
      }

      const saved = await this.jobRepo.save(
        job.update({ is_boosted: false, boosted_until: null }),
      );

      this.logger.info("Job unboosted", { id });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Job unboosted successfully",
      );
    } catch (error) {
      this.logger.error("Unboost job failed", error);
      return ResponseBuilder.internalError("Failed to unboost job");
    }
  }
}
