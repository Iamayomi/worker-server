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
    private readonly viewService: InterviewViewService,
    private readonly googleCalendarService: GoogleCalendarService,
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

      const syncGoogleEvent = interview.google_event_id
        ? this.googleCalendarService
            .deleteEvent(data.userId, interview.google_event_id)
            .catch(error => {
              this.logger.error(
                "Failed to delete Google Calendar event",
                error,
                {
                  interviewId: interview.id,
                  eventId: interview.google_event_id,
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
        "Interview cancelled successfully",
      );
    } catch (error) {
      this.logger.error("Cancel interview failed", error);
      return ResponseBuilder.internalError("Failed to cancel interview");
    }
  }
}
