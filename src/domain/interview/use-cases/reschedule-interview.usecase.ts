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
  RescheduleInterviewInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * RescheduleInterviewUseCase
 * Client confirms a new interview time. The interview is updated and the
 * reschedule counter is incremented.
 */
@Injectable()
export class RescheduleInterviewUseCase {
  private readonly logger = new StructuredLogger(
    RescheduleInterviewUseCase.name,
  );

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
    data: RescheduleInterviewInput,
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
        scheduled_at: data.scheduledAt,
        timezone: data.timezone ?? interview.timezone,
        reschedule_count: interview.reschedule_count + 1,
        proposed_reschedule_at: undefined,
        reschedule_requested_at: undefined,
      });

      const syncProviderEvent = interview.google_event_id
        ? interview.video_provider === VideoProvider.GOOGLE_MEET
          ? this.googleCalendarService.updateEvent({
              userId: data.userId,
              eventId: interview.google_event_id,
              startTime: data.scheduledAt,
              endTime: new Date(
                data.scheduledAt.getTime() +
                  interview.duration_minutes * 60 * 1000,
              ),
              timezone: data.timezone ?? interview.timezone,
            })
          : this.videoProviderService.updateEvent(
              interview.video_provider as VideoProvider,
              data.userId,
              interview.google_event_id,
              data.scheduledAt,
              interview.duration_minutes,
            )
        : Promise.resolve();
      const safeProviderSync = syncProviderEvent.catch(error => {
        this.logger.error("Failed to move interview provider event", error, {
          interviewId: interview.id,
          eventId: interview.google_event_id,
          provider: interview.video_provider,
        });
      });

      const [saved] = await Promise.all([
        this.interviewRepo.save(updated),
        this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType: InterviewEventType.RESCHEDULED,
          fromStatus: InterviewStatus.SCHEDULED,
          toStatus: InterviewStatus.SCHEDULED,
          actorId: data.userId,
          actorRole: "client",
          note: data.note,
        }),
        safeProviderSync,
      ]);

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);

      await this.notifyTalentParticipants(interview, {
        title: "Interview rescheduled",
        message: "Your interview was rescheduled",
        titleWithJob: (jobTitle: string) =>
          `Your interview for ${jobTitle} was rescheduled`,
      });

      await this.rescheduleReminder(interview, data.scheduledAt);

      const result = await this.viewService.forClient(
        saved,
        events,
        participants,
      );

      return ResponseBuilder.success(
        result,
        "Interview rescheduled successfully",
      );
    } catch (error) {
      this.logger.error("Reschedule interview failed", error);
      return ResponseBuilder.internalError("Failed to reschedule interview");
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
      this.logger.error("Failed to notify about rescheduled interview", error);
    }
  }

  private async rescheduleReminder(
    interview: Awaited<
      ReturnType<InterviewRepository["findByIdDomain"]>
    > | null,
    scheduledAt: Date,
  ): Promise<void> {
    try {
      const oldJobIds = interview?.reminder_job_ids ?? [];
      for (const jobId of oldJobIds) {
        void this.queueService.removeInterviewReminderJob(jobId);
      }
      if (!interview) return;
      const { jobId } = await this.queueService.addInterviewReminderJob({
        interviewId: interview.id,
        scheduledAt,
      });
      const updated = interview.update({ reminder_job_ids: [jobId] });
      await this.interviewRepo.save(updated);
    } catch (error) {
      this.logger.error("Failed to reschedule interview reminder", error);
    }
  }
}
