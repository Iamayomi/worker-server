import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobStatus } from "@/common";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData } from "../interface/job.interface";

export const BOOST_DURATION_DAYS = 30;

/**
 * BoostJobUseCase (Phase 1, task 1.3)
 * Pins a published job to the top of public search for 30 days.
 * Gated by the `allowsBoost` plan flag (Pro+). Re-boosting refreshes the
 * 30-day window.
 */
@Injectable()
export class BoostJobUseCase {
  private readonly logger = new StructuredLogger(BoostJobUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly planGuard: PlanGuardUseCase,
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
            "You do not have permission to boost this job",
          ),
        );
      }

      if (job.status !== JobStatus.PUBLISHED) {
        return ResponseBuilder.error(
          createBadRequestError("Only published jobs can be boosted"),
        );
      }

      if (!(await this.planGuard.hasFeature(userId, "allowsBoost"))) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Boosted job listings require the Pro plan. Please upgrade to continue.",
          ),
        );
      }


      const boostedUntil = new Date(
        Date.now() + BOOST_DURATION_DAYS * 24 * 60 * 60 * 1000,
      );
      const saved = await this.jobRepo.save(
        job.update({ is_boosted: true, boosted_until: boostedUntil }),
      );

      this.logger.info("Job boosted", { id, boostedUntil });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Job boosted successfully",
      );
    } catch (error) {
      this.logger.error("Boost job failed", error);
      return ResponseBuilder.internalError("Failed to boost job");
    }
  }
}
