import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { UserRole } from "@/common";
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
 * GetInterviewUseCase
 * Retrieves a single interview scoped to the calling user's party.
 * Admins see everything, clients (including team members from the same
 * company) and candidates can only access interviews they belong to.
 */
@Injectable()
export class GetInterviewUseCase {
  private readonly logger = new StructuredLogger(GetInterviewUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly userRepo: UserRepository,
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

      const user = await this.userRepo.findByIdDomain(data.userId);
      const isAdmin =
        !!user &&
        user.roles.some(role =>
          [UserRole.SUPER_ADMIN, UserRole.ADMIN].includes(role),
        );

      const [client, talent] = await Promise.all([
        this.clientProfileRepo.findByUserId(data.userId),
        this.talentProfileRepo.findByUserId(data.userId),
      ]);

      const isClientOwner = !!client && interview.company_id === client.id;
      const isClientTeamMember =
        !!client &&
        !isClientOwner &&
        (await this.viewService.isSameCompanyClient(client, interview));
      const isCandidate =
        !!talent &&
        (interview.candidate_id === talent.id ||
          !!(await this.interviewRepo.findParticipantByInterviewAndProfile(
            interview.id,
            talent.id,
          )));

      const access =
        isAdmin || isClientOwner || isClientTeamMember || isCandidate;

      if (!access) {
        return ResponseBuilder.error(
          createForbiddenError("You do not have access to this interview"),
        );
      }

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);

      let result: InterviewData;
      if (isAdmin) {
        result = await this.viewService.forAdmin(
          interview,
          events,
          participants,
        );
      } else if (isClientOwner || isClientTeamMember) {
        result = await this.viewService.forClient(
          interview,
          events,
          participants,
        );
      } else {
        result = await this.viewService.forTalent(
          interview,
          events,
          participants,
        );
      }

      return ResponseBuilder.success(
        result,
        "Interview retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get interview failed", error);
      return ResponseBuilder.internalError("Failed to retrieve interview");
    }
  }
}
