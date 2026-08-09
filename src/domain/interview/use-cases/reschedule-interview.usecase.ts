import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewStatus, InterviewEventType } from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { GoogleCalendarService } from "@/infrastructure/google-calendar/google-calendar.service";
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
    private readonly viewService: InterviewViewService,
    private readonly googleCalendarService: GoogleCalendarService,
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

      const syncGoogleEvent = interview.google_event_id
        ? this.googleCalendarService
            .updateEvent({
              userId: data.userId,
              eventId: interview.google_event_id,
              startTime: data.scheduledAt,
              endTime: new Date(
                data.scheduledAt.getTime() +
                  interview.duration_minutes * 60 * 1000,
              ),
              timezone: data.timezone ?? interview.timezone,
            })
            .catch(error => {
              this.logger.error("Failed to move Google Calendar event", error, {
                interviewId: interview.id,
                eventId: interview.google_event_id,
              });
            })
        : Promise.resolve();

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
        syncGoogleEvent,
      ]);

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);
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
}
