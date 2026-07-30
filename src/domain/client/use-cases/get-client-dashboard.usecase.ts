import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { JobStatus } from "@/common";
import { IApiResponse } from "@/common/interface/response.interface";
import { ClientDashboardData } from "../interface/client.interface";

interface ClientDashboardInput {
  userId: string;
}

@Injectable()
export class GetClientDashboardUseCase {
  private readonly logger = new StructuredLogger(
    GetClientDashboardUseCase.name,
  );

  constructor(
    private readonly clientRepo: ClientRepository,
    private readonly jobRepo: JobRepository,
    private readonly applicationRepo: ApplicationRepository,
  ) {}

  async execute(
    data: ClientDashboardInput,
  ): Promise<IApiResponse<ClientDashboardData>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const totalJobs = await this.jobRepo.countByClientId(profile.id);

      const activeJobs = await this.jobRepo.countByClientIdAndStatus(
        profile.id,
        JobStatus.PUBLISHED,
      );

      const jobIds = await this.jobRepo.findIdsByClientId(profile.id);

      const sevenDaysAgo = new Date();

      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const totalApplicants = await this.applicationRepo.countByJobIds(jobIds);
      const newApplicantsThisWeek =
        await this.applicationRepo.countByJobIdsSince(jobIds, sevenDaysAgo);

      return ResponseBuilder.success(
        {
          total_jobs: totalJobs,
          active_jobs: activeJobs,
          total_applicants: totalApplicants,
          new_applicants_this_week: newApplicantsThisWeek,
        },
        "Client dashboard retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get client dashboard failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve client dashboard",
      );
    }
  }
}
