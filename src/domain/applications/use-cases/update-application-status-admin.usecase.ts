import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { ApplicationPolicy } from "../policies/application.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Application } from "../entities/application.entity";
import { ApplicationStatus } from "@/common";

@Injectable()
export class UpdateApplicationStatusAdminUseCase {
  private readonly logger = new StructuredLogger(
    UpdateApplicationStatusAdminUseCase.name,
  );

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly userRepo: UserRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly policy: ApplicationPolicy,
  ) {}

  async execute(data: {
    id: string;
    toStatus: ApplicationStatus;
    note?: string;
    rejectionReason?: string;
  }): Promise<IApiResponse<{ application: { id: string; status: string } }>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      if (
        data.toStatus === ApplicationStatus.REJECTED &&
        !data.rejectionReason
      ) {
        return ResponseBuilder.error(
          createBadRequestError("A rejection reason is required"),
        );
      }

      if (!this.policy.canTransition(application.status, data.toStatus)) {
        return ResponseBuilder.error(
          createBadRequestError(
            `Cannot move application from ${application.status} to ${data.toStatus}`,
          ),
        );
      }

      const updated = application.update({
        status: data.toStatus,
        rejection_reason:
          data.toStatus === ApplicationStatus.REJECTED
            ? data.rejectionReason
            : undefined,
        client_note: data.note ?? application.snapshot().client_note,
      });

      const saved = await this.applicationRepo.save(updated);

      await this.applicationRepo.addEvent({
        applicationId: saved.id,
        fromStatus: application.status,
        toStatus: data.toStatus,
        actorRole: "admin",
        note: data.note,
      });

      await this.notifyApplicant(saved, data);

      this.logger.info("Admin updated application status", {
        applicationId: saved.id,
        fromStatus: application.status,
        toStatus: data.toStatus,
      });

      return ResponseBuilder.success(
        { application: { id: saved.id, status: saved.status } },
        "Application status updated",
      );
    } catch (error) {
      this.logger.error("Admin update application status failed", error);
      return ResponseBuilder.internalError(
        "Failed to update application status",
      );
    }
  }

  private async notifyApplicant(
    after: Application,
    data: { id: string; rejectionReason?: string },
  ): Promise<void> {
    try {
      const talentProfile = await this.talentProfileRepo.findById(
        after.talent_profile_id,
      );
      const talentUser = talentProfile
        ? await this.userRepo.findByIdDomain(talentProfile.user_id)
        : null;
      if (!talentUser) return;

      if (after.status === ApplicationStatus.REJECTED) {
        await this.notificationHandler.createInAppNotification({
          userId: talentUser.id,
          category: NotificationCategory.APPLICATION,
          title: "Application update",
          message: data.rejectionReason
            ? `Your application was rejected: ${data.rejectionReason}`
            : "Your application was rejected",
          metadata: { applicationId: after.id },
        });
        return;
      }

      if (after.status === ApplicationStatus.OFFERED) {
        await this.notificationHandler.createInAppNotification({
          userId: talentUser.id,
          category: NotificationCategory.OFFER,
          title: "You have an offer!",
          message: "A client made you an offer. Review it now.",
          metadata: { applicationId: after.id },
        });
        return;
      }

      await this.notificationHandler.createInAppNotification({
        userId: talentUser.id,
        category: NotificationCategory.APPLICATION,
        title: "Application update",
        message: `Your application status changed to ${after.status}`,
        metadata: { applicationId: after.id },
      });
    } catch (error) {
      this.logger.error("Failed to notify about admin status change", error);
    }
  }
}
