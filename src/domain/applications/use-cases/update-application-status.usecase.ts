import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { EmailHandler } from "@/infrastructure/events/handlers/email.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { ApplicationPolicy } from "../policies/application.policy";
import { ApplicationViewService } from "../policies/application.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";
import { ApplicationStatus } from "@/common";

const CLIENT_ACTIONS: ApplicationStatus[] = [
  ApplicationStatus.UNDER_REVIEW,
  ApplicationStatus.SHORTLISTED,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.OFFERED,
  ApplicationStatus.ACCEPTED,
  ApplicationStatus.REJECTED,
];

@Injectable()
export class UpdateApplicationStatusUseCase {
  private readonly logger = new StructuredLogger(
    UpdateApplicationStatusUseCase.name,
  );

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly userRepo: UserRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly emailHandler: EmailHandler,
    private readonly policy: ApplicationPolicy,
    private readonly viewService: ApplicationViewService,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
    toStatus: ApplicationStatus;
    note?: string;
    rejectionReason?: string;
  }): Promise<IApiResponse<ApplicationData>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(data.id);
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      if (data.toStatus === ApplicationStatus.REJECTED) {
        if (!data.rejectionReason) {
          return ResponseBuilder.error(
            createBadRequestError("A rejection reason is required"),
          );
        }
      }

      const [talentProfile, clientProfile] = await Promise.all([
        this.talentProfileRepo.findByUserId(data.userId),
        this.clientProfileRepo.findByUserId(data.userId),
      ]);

      const isTalentOwner =
        talentProfile && talentProfile.id === application.talent_profile_id;

      let isClientOwner = false;
      if (clientProfile) {
        const job = await this.jobRepo.findByIdDomain(application.job_id);
        isClientOwner = !!job && job.clientId === clientProfile.id;
      }

      let actorRole: "talent" | "client";

      if (isTalentOwner) {
        const talentActions: ApplicationStatus[] = [
          ApplicationStatus.WITHDRAWN,
          ApplicationStatus.ACCEPTED,
        ];
        if (!talentActions.includes(data.toStatus)) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "Only the client can change the application status",
            ),
          );
        }
        if (!this.policy.canTransition(application.status, data.toStatus)) {
          return ResponseBuilder.error(
            createBadRequestError(
              `Cannot move application from ${application.status} to ${data.toStatus}`,
            ),
          );
        }
        actorRole = "talent";
      } else if (isClientOwner) {
        if (!CLIENT_ACTIONS.includes(data.toStatus)) {
          return ResponseBuilder.error(
            createPermissionDeniedError("Invalid client action"),
          );
        }
        actorRole = "client";
      } else {
        return ResponseBuilder.error(
          createPermissionDeniedError("This application"),
        );
      }

      const updated = application.update({
        status: data.toStatus,
        rejection_reason:
          data.toStatus === ApplicationStatus.REJECTED
            ? data.rejectionReason
            : undefined,
        client_note:
          actorRole === "client"
            ? data.note
            : application.snapshot().client_note,
      });

      const saved = await this.applicationRepo.save(updated);

      await this.applicationRepo.addEvent({
        applicationId: saved.id,
        fromStatus: application.status,
        toStatus: data.toStatus,
        actorId: data.userId,
        actorRole,
        note: data.note,
      });

      await this.notifyOtherParty(application, saved, actorRole, data);

      const events = await this.applicationRepo.findEventsByApplicationId(
        saved.id,
      );

      return ResponseBuilder.success(
        actorRole === "client"
          ? await this.viewService.forClient(saved, events)
          : await this.viewService.forTalent(saved, events),
        "Application status updated",
      );
    } catch (error) {
      this.logger.error("Update application status failed", error);
      return ResponseBuilder.internalError(
        "Failed to update application status",
      );
    }
  }

  private async notifyOtherParty(
    before: Awaited<ReturnType<ApplicationRepository["findByIdDomain"]>>,
    after: Awaited<ReturnType<ApplicationRepository["findByIdDomain"]>>,
    actorRole: "talent" | "client",
    data: { id: string; rejectionReason?: string },
  ): Promise<void> {
    try {
      if (actorRole === "talent") {
        const job = await this.jobRepo.findByIdDomain(before?.job_id);
        const clientProfile = job
          ? await this.clientProfileRepo.findById(job.clientId)
          : null;
        const clientUser = clientProfile
          ? await this.userRepo.findByIdDomain(clientProfile.user_id)
          : null;
        if (clientUser) {
          const isAccepted = after?.status === ApplicationStatus.ACCEPTED;
          await this.notificationHandler.createInAppNotification({
            userId: clientUser.id,
            category: NotificationCategory.APPLICATION,
            title: isAccepted ? "Offer accepted" : "Application withdrawn",
            message: isAccepted
              ? "A candidate accepted your offer"
              : "A candidate withdrew their application",
            metadata: { applicationId: data.id },
          });
        }
        return;
      }

      const talentProfile = await this.talentProfileRepo.findById(
        before?.talent_profile_id,
      );
      const talentUser = talentProfile
        ? await this.userRepo.findByIdDomain(talentProfile.user_id)
        : null;
      if (!talentUser) return;

      const job = await this.jobRepo.findByIdDomain(before?.job_id);
      const jobTitle = job?.title;

      if (after?.status === ApplicationStatus.REJECTED) {
        await this.notificationHandler.createInAppNotification({
          userId: talentUser.id,
          category: NotificationCategory.APPLICATION,
          title: "Application update",
          message: data.rejectionReason
            ? `Your application was rejected: ${data.rejectionReason}`
            : "Your application was rejected",
          metadata: { applicationId: data.id },
        });
        await this.emailHandler.sendApplicationRejectedEmail(talentUser.email, {
          jobTitle,
          reason: data.rejectionReason,
        });
        return;
      }

      if (after?.status === ApplicationStatus.OFFERED) {
        await this.notificationHandler.createInAppNotification({
          userId: talentUser.id,
          category: NotificationCategory.OFFER,
          title: "You have an offer!",
          message: "A client made you an offer. Review it now.",
          metadata: { applicationId: data.id },
        });
        await this.emailHandler.sendOfferLetterEmail(talentUser.email, {
          jobTitle,
        });
        return;
      }

      await this.notificationHandler.createInAppNotification({
        userId: talentUser.id,
        category: NotificationCategory.APPLICATION,
        title: "Application update",
        message: `Your application status changed to ${after?.status}`,
        metadata: { applicationId: data.id },
      });
    } catch (error) {
      this.logger.error("Failed to notify about status change", error);
    }
  }
}
