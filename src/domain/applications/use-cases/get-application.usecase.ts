import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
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
    private readonly notificationHandler: NotificationHandler,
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
          await this.notifyApplicationViewed(application);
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

  /**
   * Notifies the candidate that their application was viewed by the client.
   */
  private async notifyApplicationViewed(
    application: Awaited<ReturnType<ApplicationRepository["findByIdDomain"]>>,
  ): Promise<void> {
    try {
      if (!application) return;
      const talent = await this.talentProfileRepo.findById(
        application.talent_profile_id,
      );
      if (!talent) return;
      await this.notificationHandler.createInAppNotification({
        userId: talent.user_id,
        category: NotificationCategory.APPLICATION,
        title: "Application viewed",
        message: "A recruiter viewed your application",
        metadata: { applicationId: application.id },
      });
    } catch (error) {
      this.logger.error("Failed to notify about application view", error);
    }
  }
}
