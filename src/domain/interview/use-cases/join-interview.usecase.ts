import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  InterviewStatus,
  InterviewEventType,
  InterviewParty,
  InterviewRsvpStatus,
} from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { InterviewViewService } from "../policies/interview.policy";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  JoinInterviewInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * JoinInterviewUseCase
 * A client team member (another profile from the owning client's company)
 * joins an interview as an interviewer. Joining is only allowed while the
 * interview has not been completed or cancelled.
 */
@Injectable()
export class JoinInterviewUseCase {
  private readonly logger = new StructuredLogger(JoinInterviewUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: JoinInterviewInput,
  ): Promise<IApiResponse<InterviewData>> {
    try {
      const interview = await this.interviewRepo.findByIdDomain(data.id);
      if (!interview) {
        return ResponseBuilder.error(createNotFoundError("Interview", "id"));
      }

      const client = await this.clientProfileRepo.findByUserId(data.userId);
      if (!client) {
        return ResponseBuilder.error(
          createForbiddenError("A client profile is required to join"),
        );
      }

      const sameCompany = await this.viewService.isSameCompanyClient(
        client,
        interview,
      );
      if (!sameCompany) {
        return ResponseBuilder.error(
          createForbiddenError("You are not part of this interview"),
        );
      }

      if (
        interview.status === InterviewStatus.COMPLETED ||
        interview.status === InterviewStatus.CANCELLED
      ) {
        return ResponseBuilder.error("This interview can no longer be joined");
      }

      await this.interviewRepo.addParticipant({
        interviewId: interview.id,
        party: InterviewParty.CLIENT,
        profileId: client.id,
        rsvpStatus: InterviewRsvpStatus.ACCEPTED,
        note: data.note,
      });

      await this.interviewRepo.addEvent({
        interviewId: interview.id,
        eventType: InterviewEventType.JOINED,
        fromStatus: interview.status,
        toStatus: interview.status,
        actorId: data.userId,
        actorRole: "client",
        note: data.note,
      });

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);
      const result = await this.viewService.forClient(
        interview,
        events,
        participants,
      );

      return ResponseBuilder.success(result, "Joined interview successfully");
    } catch (error) {
      this.logger.error("Join interview failed", error);
      return ResponseBuilder.internalError("Failed to join interview");
    }
  }
}
