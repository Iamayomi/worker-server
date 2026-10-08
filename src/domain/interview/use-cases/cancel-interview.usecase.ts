import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  InterviewStatus,
  InterviewEventType,
  InterviewParty,
  VideoProvider,
} from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/common";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { GoogleCalendarService } from "@/infrastructure/google/google-calendar.service";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";
import { InterviewViewService } from "../policies/interview.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  InterviewActionInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * CancelInterviewUseCase
 * Client cancels a scheduled interview (SCHEDULED -> CANCELLED).
 */
@Injectable()
export class CancelInterviewUseCase {
  private readonly logger = new StructuredLogger(CancelInterviewUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly queueService: QueueService,
    private readonly viewService: InterviewViewService,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly videoProviderService: MicrosoftCalendarService,
  ) {}

  async execute(
    data: InterviewActionInput,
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

      if (interview.status === InterviewStatus.CANCELLED) {
        return ResponseBuilder.error("Interview is already cancelled");
      }

      if (interview.status !== InterviewStatus.SCHEDULED) {
        return ResponseBuilder.error(
          "Only scheduled interviews can be cancelled",
        );
      }

      const updated = interview.update({ status: InterviewStatus.CANCELLED });

      const syncProviderEvent = interview.google_event_id
        ? (interview.video_provider === VideoProvider.GOOGLE_MEET
            ? this.googleCalendarService.deleteEvent(
                data.userId,
                interview.google_event_id,
              )
            : this.videoProviderService.deleteEvent(
                interview.video_provider as VideoProvider,
                data.userId,
                interview.google_event_id,
              )
          ).catch(error => {
            this.logger.error(
              "Failed to delete interview provider event",
              error,
              {
                interviewId: interview.id,
                eventId: interview.google_event_id,
                provider: interview.video_provider,
              },
            );
          })
        : Promise.resolve();

      const [saved] = await Promise.all([
        this.interviewRepo.save(updated),
        this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType: InterviewEventType.CANCELLED,
          fromStatus: interview.status,
          toStatus: InterviewStatus.CANCELLED,
          actorId: data.userId,
          actorRole: "client",
          note: data.note,
        }),
        syncProviderEvent,
      ]);

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);

      await this.notifyTalentParticipants(interview, {
        title: "Interview cancelled",
        message: "Your interview was cancelled",
        titleWithJob: (jobTitle: string) =>
          `Your interview for ${jobTitle} was cancelled`,
      });

      this.removeReminderJobs(interview);

      const result = await this.viewService.forClient(
        saved,
        events,
        participants,
      );

      return ResponseBuilder.success(
        result,
        "Interview cancelled successfully",
      );
    } catch (error) {
      this.logger.error("Cancel interview failed", error);
      return ResponseBuilder.internalError("Failed to cancel interview");
    }
  }

  private async notifyTalentParticipants(
    interview: Awaited<ReturnType<InterviewRepository["findByIdDomain"]>>,
    options: {
      title: string;
      message: string;
      titleWithJob: (jobTitle: string) => string;
    },
  ): Promise<void> {
    try {
      const job = await this.jobRepo.findByIdDomain(interview?.job_id ?? "");
      // Party filter in SQL + single batched talent lookup (replaces N+1).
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
          title: options.title,
          message: job?.title
            ? options.titleWithJob(job.title)
            : options.message,
          metadata: { interviewId: interview?.id },
        });
      }
    } catch (error) {
      this.logger.error("Failed to notify about cancelled interview", error);
    }
  }

  private removeReminderJobs(
    interview: Awaited<
      ReturnType<InterviewRepository["findByIdDomain"]>
    > | null,
  ): void {
    const jobIds = interview?.reminder_job_ids ?? [];
    for (const jobId of jobIds) {
      void this.queueService.removeInterviewReminderJob(jobId);
    }
  }
}
