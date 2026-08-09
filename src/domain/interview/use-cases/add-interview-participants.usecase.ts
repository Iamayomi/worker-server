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
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { InterviewViewService } from "../policies/interview.policy";
import { Interview } from "../entities/interview.entity";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AddInterviewParticipantsInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * AddInterviewParticipantsUseCase
 * The owning client adds more talents (candidates) or client team members
 * (interviewers) to an existing interview.
 */
@Injectable()
export class AddInterviewParticipantsUseCase {
  private readonly logger = new StructuredLogger(
    AddInterviewParticipantsUseCase.name,
  );

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: AddInterviewParticipantsInput,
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

      if (
        interview.status === InterviewStatus.COMPLETED ||
        interview.status === InterviewStatus.CANCELLED
      ) {
        return ResponseBuilder.error(
          "Participants cannot be added to a completed or cancelled interview",
        );
      }

      const candidates = await this.resolveCandidateIds(
        interview,
        data.candidateIds,
      );
      if (candidates === null) {
        return ResponseBuilder.error(
          "One or more candidates have not applied to this job",
        );
      }

      const interviewers = await this.resolveInterviewerIds(
        data.interviewerIds,
      );

      const added = await this.interviewRepo.addParticipants([
        ...candidates.map(profileId => ({
          interviewId: interview.id,
          party: InterviewParty.TALENT,
          profileId,
          rsvpStatus: InterviewRsvpStatus.INVITED,
          note: data.note,
        })),
        ...interviewers.map(profileId => ({
          interviewId: interview.id,
          party: InterviewParty.CLIENT,
          profileId,
          rsvpStatus: InterviewRsvpStatus.ACCEPTED,
          note: data.note,
        })),
      ]);

      if (added.length > 0) {
        await this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType: InterviewEventType.PARTICIPANT_ADDED,
          fromStatus: interview.status,
          toStatus: interview.status,
          actorId: data.userId,
          actorRole: "client",
          note: data.note,
        });
      }

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);
      const result = await this.viewService.forClient(
        interview,
        events,
        participants,
      );

      return ResponseBuilder.success(result, "Participants added successfully");
    } catch (error) {
      this.logger.error("Add interview participants failed", error);
      return ResponseBuilder.internalError("Failed to add participants");
    }
  }

  private async resolveCandidateIds(
    interview: Interview,
    candidateIds?: string[],
  ): Promise<string[] | null> {
    const existing = await this.interviewRepo.findParticipantsByInterviewId(
      interview.id,
    );
    const existingTalent = new Set(
      existing
        .filter(p => p.party === InterviewParty.TALENT)
        .map(p => p.profile_id),
    );

    const ids: string[] = [];
    if (candidateIds?.length) {
      for (const candidateId of candidateIds) {
        if (existingTalent.has(candidateId)) continue;
        const application = await this.applicationRepo.findByJobAndTalent(
          interview.job_id,
          candidateId,
        );
        if (!application) return null;
        ids.push(candidateId);
      }
    }
    return ids;
  }

  private async resolveInterviewerIds(
    interviewerIds?: string[],
  ): Promise<string[]> {
    if (!interviewerIds?.length) return [];
    const resolved: string[] = [];
    for (const profileId of interviewerIds) {
      const client = await this.clientProfileRepo.findById(profileId);
      if (client) resolved.push(profileId);
    }
    return resolved;
  }
}
