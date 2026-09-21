import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PlanType, JobStatus } from "@/common";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { UsageLimitService } from "@/infrastructure/cache/usage-limit.service";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobAlertPublisher } from "@/infrastructure/events/publishers/job-alert.publisher";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

const MAX_ALERTS_PER_DAY = 3;

export interface DistributeJobAlertData {
  targeted: number;
}

/**
 * DistributeJobAlertUseCase
 * Distributes a job alert to matching public talent for a client-owned,
 * published job (Pro+ feature, gated by `allowsJobAlertDistribution`).
 * Rate-limited per employer per day to prevent spam.
 */
@Injectable()
export class DistributeJobAlertUseCase {
  private readonly logger = new StructuredLogger(
    DistributeJobAlertUseCase.name,
  );

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly planGuard: PlanGuardUseCase,
    private readonly usageLimitService: UsageLimitService,
    private readonly jobAlertPublisher: JobAlertPublisher,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<DistributeJobAlertData>> {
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
            "You do not have permission to distribute an alert for this job",
          ),
        );
      }

      if (job.status !== JobStatus.PUBLISHED) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Only published jobs can be distributed in an alert",
          ),
        );
      }

      const denied = await this.planGuard.requirePlan(
        userId,
        PlanType.PRO,
        "Job alert distribution",
      );
      if (denied) {
        return ResponseBuilder.error(createBadRequestError(denied));
      }

      const usage = await this.usageLimitService.checkDailyLimit(
        userId,
        "job-alert-distribution",
        MAX_ALERTS_PER_DAY,
      );
      if (!usage.allowed) {
        return ResponseBuilder.error(
          createBadRequestError(
            `You have reached the daily limit of ${MAX_ALERTS_PER_DAY} job alert distributions. Please try again tomorrow.`,
          ),
        );
      }


      const targets = await this.talentProfileRepo.findEmailsForJob(job);
      const snapshot = job.snapshot();

      for (const target of targets) {
        await this.jobAlertPublisher.jobAlertBlast({
          userId: target.userId,
          email: target.email,
          jobTitle: snapshot.title,
          companyName: profile.company_name,
          location: snapshot.location,
          workPreference: snapshot.work_preference,
          employmentType: snapshot.employment_type,
          expiresAt: snapshot.expires_at.toISOString(),
        });
      }

      this.logger.info("Job alert distributed", {
        id,
        targeted: targets.length,
      });

      return ResponseBuilder.success(
        { targeted: targets.length },
        "Job alert distributed successfully",
      );
    } catch (error) {
      this.logger.error("Distribute job alert failed", error);
      return ResponseBuilder.internalError("Failed to distribute job alert");
    }
  }
}
