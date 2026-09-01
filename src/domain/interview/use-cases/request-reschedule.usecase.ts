import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewStatus, InterviewEventType, InterviewParty } from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import { InterviewViewService } from "../policies/interview.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  RequestRescheduleInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * RequestRescheduleUseCase
 * Client proposes a new interview time. Status stays SCHEDULED and the
 * proposal is recorded on the interview until the time is confirmed.
 */
@Injectable()
export class RequestRescheduleUseCase {
  private readonly logger = new StructuredLogger(RequestRescheduleUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: RequestRescheduleInput,
  ): Promise<IApiResponse<InterviewData>> {
    try {
      const interview = await this.interviewRepo.findByIdDomain(data.id);
      if (!interview) {
        return ResponseBuilder.error(createNotFoundError("Interview", "id"));
      }

      const client = await this.clientProfileRepo.findByUserId(data.userId);
      if (!client || interview.company_id !== client.id) {
        return ResponseBuilder.error(
          createForbiddenError("You do not own this interview"),
        );
      }

      if (interview.status !== InterviewStatus.SCHEDULED) {
        return ResponseBuilder.error(
          "Only scheduled interviews can be rescheduled",
        );
      }

      const updated = interview.update({
        proposed_reschedule_at: data.proposedAt,
        reschedule_requested_at: new Date(),
      });

      const [saved] = await Promise.all([
        this.interviewRepo.save(updated),
        this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType: InterviewEventType.RESCHEDULE_REQUESTED,
          fromStatus: InterviewStatus.SCHEDULED,
          toStatus: InterviewStatus.SCHEDULED,
          actorId: data.userId,
          actorRole: "client",
          note: data.note,
        }),
      ]);

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);

      await this.notifyTalentParticipants(interview);

      const result = await this.viewService.forClient(
        saved,
        events,
        participants,
      );

      return ResponseBuilder.success(
        result,
        "Reschedule request submitted successfully",
      );
    } catch (error) {
      this.logger.error("Request reschedule failed", error);
      return ResponseBuilder.internalError("Failed to request reschedule");
    }
  }

  private async notifyTalentParticipants(
    interview: Awaited<ReturnType<InterviewRepository["findByIdDomain"]>>,
  ): Promise<void> {
    try {
      const job = await this.jobRepo.findByIdDomain(interview?.job_id ?? "");
      const talentProfileIds =
        await this.interviewRepo.findParticipantProfileIdsByInterviewId(
          interview?.id ?? "",
          InterviewParty.TALENT,
        );
      const talents = await this.talentProfileRepo.findByIds(talentProfileIds);
      for (const talent of talents) {
        await this.notificationHandler.createInAppNotification({
          userId: talent.user_id,
          category: NotificationCategory.INTERVIEW,
          title: "Reschedule requested",
          message: job?.title
            ? `A new time was proposed for your interview for ${job.title}`
            : "A new time was proposed for your interview",
          metadata: { interviewId: interview?.id },
        });
      }
    } catch (error) {
      this.logger.error("Failed to notify about reschedule request", error);
    }
  }
}
