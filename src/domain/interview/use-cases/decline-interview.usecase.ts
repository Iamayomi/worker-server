import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  InterviewStatus,
  InterviewEventType,
  InterviewParty,
  InterviewRsvpStatus,
} from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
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
 * DeclineInterviewUseCase
 * A candidate declines their interview invitation. The response is tracked per
 * participant, so the rest of the interview can still go ahead. If every
 * invited talent has declined before the interview was scheduled, the whole
 * interview is cancelled.
 */
@Injectable()
export class DeclineInterviewUseCase {
  private readonly logger = new StructuredLogger(DeclineInterviewUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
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

      if (
        interview.status === InterviewStatus.COMPLETED ||
        interview.status === InterviewStatus.CANCELLED
      ) {
        return ResponseBuilder.error(
          "This interview can no longer be declined",
        );
      }

      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent) {
        return ResponseBuilder.error(
          createForbiddenError("You do not own this interview"),
        );
      }

      let participant =
        await this.interviewRepo.findParticipantByInterviewAndProfile(
          interview.id,
          talent.id,
        );

      if (!participant) {
        if (interview.candidate_id !== talent.id) {
          return ResponseBuilder.error(
            createForbiddenError("You are not part of this interview"),
          );
        }
        participant = await this.interviewRepo.addParticipant({
          interviewId: interview.id,
          party: InterviewParty.TALENT,
          profileId: talent.id,
          rsvpStatus: InterviewRsvpStatus.INVITED,
        });
      }

      if (participant.rsvp_status === InterviewRsvpStatus.DECLINED) {
        return ResponseBuilder.error("You already declined this interview");
      }

      const declined = participant.update({
        rsvp_status: InterviewRsvpStatus.DECLINED,
        responded_at: new Date(),
        note: data.note,
      });

      await this.interviewRepo.updateParticipant(declined);

      let updated = interview;
      const eventType = InterviewEventType.DECLINED;
      const fromStatus: InterviewStatus = interview.status;
      let toStatus: InterviewStatus = interview.status;

      if (interview.status === InterviewStatus.INVITED) {
        const participants =
          await this.interviewRepo.findParticipantsByInterviewId(interview.id);
        const hasRemainingTalent = participants.some(
          p =>
            p.party === InterviewParty.TALENT &&
            p.rsvp_status !== InterviewRsvpStatus.DECLINED,
        );
        if (!hasRemainingTalent) {
          updated = interview.update({ status: InterviewStatus.CANCELLED });
          toStatus = InterviewStatus.CANCELLED;
        }
      }

      await this.interviewRepo.save(updated);
      await this.interviewRepo.addEvent({
        interviewId: interview.id,
        eventType,
        fromStatus,
        toStatus,
        actorId: data.userId,
        actorRole: "candidate",
        note: data.note,
      });

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);
      const result = await this.viewService.forTalent(
        updated,
        events,
        participants,
      );

      return ResponseBuilder.success(result, "Interview declined successfully");
    } catch (error) {
      this.logger.error("Decline interview failed", error);
      return ResponseBuilder.internalError("Failed to decline interview");
    }
  }
}
