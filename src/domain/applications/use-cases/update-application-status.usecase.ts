import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ApplicationPolicy } from "../policies/application.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
} from "@/common/responses";
import { ApplicationStatus, EmailTemplateName } from "@/common";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { UpdateApplicationStatusDto } from "@/presentation/applications/dto/application.dto";

@Injectable()
export class UpdateApplicationStatusUseCase {
  private readonly logger = new StructuredLogger(
    UpdateApplicationStatusUseCase.name,
  );

  constructor(
    private readonly clientRepo: ClientRepository,
    private readonly jobRepo: JobRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentRepo: TalentRepository,
    private readonly userRepo: UserRepository,
    private readonly policy: ApplicationPolicy,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(
    data: UpdateApplicationStatusDto,
  ): Promise<IApiResponse<ApplicationData>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      const job = await this.jobRepo.findByIdDomain(application.job_id);
      if (!job || job.clientId !== profile.id) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      if (!this.policy.isValidTransition(application.status, data.status)) {
        return ResponseBuilder.error(
          createBadRequestError(
            `Cannot transition from ${application.status} to ${data.status}`,
          ),
        );
      }

      const updated = application.update({ status: data.status });
      await this.applicationRepo.save(updated);

      this.logger.info("Application status updated", {
        id: data.id,
        status: data.status,
      });

      if (data.status === ApplicationStatus.OFFERED) {
        await this.sendOfferNotification(application.talent_id, job.title);
      }

      return ResponseBuilder.success(
        updated.toJSON(),
        "Application status updated successfully",
      );
    } catch (error) {
      this.logger.error("Update application status failed", error);
      return ResponseBuilder.internalError(
        "Failed to update application status",
      );
    }
  }

  private async sendOfferNotification(
    talentId: string,
    jobTitle: string,
  ): Promise<void> {
    try {
      const talent = await this.talentRepo.findByIdDomain(talentId);
      if (!talent) {
        this.logger.warn("Talent not found for offer notification", {
          talentId,
        });
        return;
      }

      const user = await this.userRepo.findByIdDomain(talent.user_id);
      if (!user) {
        this.logger.warn("User not found for offer notification", {
          userId: talent.user_id,
        });
        return;
      }

      const title = "You have received an offer!";
      const message = `Congratulations! You have received an offer for the position "${jobTitle}".`;

      await Promise.all([
        this.notificationHandler.createInAppNotification({
          userId: user.id,
          category: NotificationCategory.OFFER,
          title,
          message,
          metadata: { talentId },
        }),
        this.notificationHandler.createEmailNotification({
          userId: user.id,
          email: user.email,
          category: NotificationCategory.OFFER,
          title,
          message,
          templateName: EmailTemplateName.OFFER_LETTER,
          templateData: {
            jobTitle,
            talentName: `${talent.first_name} ${talent.last_name}`,
          },
        }),
      ]);
    } catch (error) {
      this.logger.error("Failed to send offer notification", error);
    }
  }
}
