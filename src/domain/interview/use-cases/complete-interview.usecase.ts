import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewStatus, InterviewEventType } from "@/common";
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
  InterviewActionInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * CompleteInterviewUseCase
 * Client marks a scheduled interview as completed (SCHEDULED -> COMPLETED).
 */
@Injectable()
export class CompleteInterviewUseCase {
  private readonly logger = new StructuredLogger(CompleteInterviewUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly viewService: InterviewViewService,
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

      if (interview.status !== InterviewStatus.SCHEDULED) {
        return ResponseBuilder.error(
          "Only scheduled interviews can be marked complete",
        );
      }

      const updated = interview.update({ status: InterviewStatus.COMPLETED });

      const [saved] = await Promise.all([
        this.interviewRepo.save(updated),
        this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType: InterviewEventType.COMPLETED,
          fromStatus: InterviewStatus.SCHEDULED,
          toStatus: InterviewStatus.COMPLETED,
          actorId: data.userId,
          actorRole: "client",
          note: data.note,
        }),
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

      return ResponseBuilder.success(result, "Interview marked as completed");
    } catch (error) {
      this.logger.error("Complete interview failed", error);
      return ResponseBuilder.internalError("Failed to complete interview");
    }
  }
}
