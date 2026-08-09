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
 * AcceptInterviewUseCase
 * A candidate accepts their interview invitation. The response is tracked per
 * participant (rsvp_status), so multiple candidates can join the same
 * interview session independently. The interview moves to SCHEDULED once at
 * least one candidate has accepted.
 */
@Injectable()
export class AcceptInterviewUseCase {
  private readonly logger = new StructuredLogger(AcceptInterviewUseCase.name);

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
          "This interview can no longer be accepted",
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

      if (participant.rsvp_status === InterviewRsvpStatus.ACCEPTED) {
        return ResponseBuilder.error("You already accepted this interview");
      }
      if (participant.rsvp_status === InterviewRsvpStatus.DECLINED) {
        return ResponseBuilder.error(
          "You declined this interview and cannot accept again",
        );
      }

      const accepted = participant.update({
        rsvp_status: InterviewRsvpStatus.ACCEPTED,
        responded_at: new Date(),
        note: data.note,
      });

      const transitions =
        interview.status === InterviewStatus.INVITED
          ? { status: InterviewStatus.SCHEDULED }
          : {};

      const updated = interview.update(transitions);

      await this.interviewRepo.updateParticipant(accepted);
      await this.interviewRepo.save(updated);

      await this.interviewRepo.addEvent({
        interviewId: interview.id,
        eventType: InterviewEventType.ACCEPTED,
        fromStatus: InterviewStatus.INVITED,
        toStatus: InterviewStatus.SCHEDULED,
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

      return ResponseBuilder.success(result, "Interview accepted successfully");
    } catch (error) {
      this.logger.error("Accept interview failed", error);
      return ResponseBuilder.internalError("Failed to accept interview");
    }
  }
}
