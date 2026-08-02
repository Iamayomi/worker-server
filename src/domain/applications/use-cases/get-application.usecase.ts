import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationViewService } from "../policies/application.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";

@Injectable()
export class GetApplicationUseCase {
  private readonly logger = new StructuredLogger(GetApplicationUseCase.name);

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly viewService: ApplicationViewService,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<ApplicationData>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      const [talentProfile, clientProfile] = await Promise.all([
        this.talentProfileRepo.findByUserId(data.userId),
        this.clientProfileRepo.findByUserId(data.userId),
      ]);

      const events = await this.applicationRepo.findEventsByApplicationId(
        application.id,
      );

      if (talentProfile && talentProfile.id === application.talent_profile_id) {
        return ResponseBuilder.success(
          await this.viewService.forTalent(application, events),
        );
      }

      if (clientProfile) {
        const job = await this.jobRepo.findByIdDomain(application.job_id);
        if (job && job.clientId === clientProfile.id) {
          return ResponseBuilder.success(
            await this.viewService.forClient(application, events),
          );
        }
      }

      return ResponseBuilder.error(
        createPermissionDeniedError("Access to this application"),
      );
    } catch (error) {
      this.logger.error("Get application failed", error);
      return ResponseBuilder.internalError("Failed to retrieve application");
    }
  }
}
