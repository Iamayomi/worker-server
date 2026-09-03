import { Injectable } from "@nestjs/common";
import { UserRole, JobStatus } from "@/common";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { BillingUsageData } from "../interface/billing.interface";

@Injectable()
export class GetBillingUsageUseCase {
  constructor(
    private readonly planGuard: PlanGuardService,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(userId: string): Promise<IApiResponse<BillingUsageData>> {
    try {
      const entitlement = await this.planGuard.getEntitlement(userId);
      const limits = entitlement.limits;

      let activeJobs = 0;
      const profile = await this.clientProfileRepo.findByUserId(userId);
      if (profile) {
        activeJobs = await this.jobRepo.countByClientIdAndStatus(
          profile.id!,
          JobStatus.PUBLISHED,
        );
      }

      const CLIENT_TEAM_ROLES = [
        UserRole.CLIENT_ADMIN,
        UserRole.CLIENT_RECRUITER,
      ];
      const currentSeats = await this.userRepo.countRecruiterSeatsByInviter(
        userId,
        CLIENT_TEAM_ROLES,
      );

      const maxJobs = limits.maxActiveJobs;
      const maxSeats = limits.maxRecruiterSeats;

      return ResponseBuilder.success(
        {
          effectivePlan: entitlement.effectivePlan,
          jobPostings: {
            current: activeJobs,
            max: Number.isFinite(maxJobs) ? maxJobs : 0,
            unlimited: !Number.isFinite(maxJobs),
          },
          recruiterSeats: {
            current: currentSeats,
            max: Number.isFinite(maxSeats) ? maxSeats : 0,
            unlimited: !Number.isFinite(maxSeats),
          },
        },
        "Usage retrieved",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve usage");
    }
  }
}
