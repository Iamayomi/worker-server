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
  SubmitFeedbackInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * SubmitFeedbackUseCase
 * Client submits a rating / feedback for a completed interview.
 */
@Injectable()
export class SubmitFeedbackUseCase {
  private readonly logger = new StructuredLogger(SubmitFeedbackUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: SubmitFeedbackInput,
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

      if (interview.status !== InterviewStatus.COMPLETED) {
        return ResponseBuilder.error(
          "Feedback can only be submitted for completed interviews",
        );
      }

      const breakdown =
        data.technicalSkills != null &&
        data.communication != null &&
        data.experience != null &&
        data.cultureFit != null;

      const rating =
        data.rating ??
        (breakdown
          ? Math.round(
              (data.technicalSkills +
                data.communication +
                data.experience +
                data.cultureFit) /
                4,
            )
          : undefined);

      const updated = interview.update({
        rating,
        technical_skills_rating: data.technicalSkills,
        communication_rating: data.communication,
        experience_rating: data.experience,
        culture_fit_rating: data.cultureFit,
        recommendation: data.recommendation,
        feedback: data.feedback,
      });

      const [saved] = await Promise.all([
        this.interviewRepo.save(updated),
        this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType: InterviewEventType.FEEDBACK_SUBMITTED,
          fromStatus: InterviewStatus.COMPLETED,
          toStatus: InterviewStatus.COMPLETED,
          actorId: data.userId,
          actorRole: "client",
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

      return ResponseBuilder.success(result, "Feedback submitted successfully");
    } catch (error) {
      this.logger.error("Submit feedback failed", error);
      return ResponseBuilder.internalError("Failed to submit feedback");
    }
  }
}
