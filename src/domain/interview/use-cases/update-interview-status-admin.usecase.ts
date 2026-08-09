import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewStatus, InterviewEventType } from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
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
  UpdateInterviewStatusAdminInput,
  InterviewData,
} from "../interface/interview.interface";

/**
 * UpdateInterviewStatusAdminUseCase
 * Admin override of an interview status. Only valid state-machine
 * transitions are accepted.
 */
@Injectable()
export class UpdateInterviewStatusAdminUseCase {
  private readonly logger = new StructuredLogger(
    UpdateInterviewStatusAdminUseCase.name,
  );

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly userRepo: UserRepository,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: UpdateInterviewStatusAdminInput,
  ): Promise<IApiResponse<InterviewData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      const isAdmin =
        !!user &&
        user.roles.some(role =>
          [UserRole.SUPER_ADMIN, UserRole.ADMIN].includes(role),
        );

      if (!isAdmin) {
        return ResponseBuilder.error(
          createForbiddenError("Admin privileges required"),
        );
      }

      const interview = await this.interviewRepo.findByIdDomain(data.id);
      if (!interview) {
        return ResponseBuilder.error(createNotFoundError("Interview", "id"));
      }

      if (interview.status === data.toStatus) {
        return ResponseBuilder.error(
          "Interview is already in the requested status",
        );
      }

      const updated = interview.update({ status: data.toStatus });

      const eventType = this.toEventType(interview.status, data.toStatus);

      const [saved] = await Promise.all([
        this.interviewRepo.save(updated),
        this.interviewRepo.addEvent({
          interviewId: interview.id,
          eventType,
          fromStatus: interview.status,
          toStatus: data.toStatus,
          actorId: data.userId,
          actorRole: "admin",
          note: data.note,
        }),
      ]);

      const [events, participants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);
      const result = await this.viewService.forAdmin(
        saved,
        events,
        participants,
      );

      return ResponseBuilder.success(
        result,
        "Interview status updated successfully",
      );
    } catch (error) {
      this.logger.error("Update interview status (admin) failed", error);
      return ResponseBuilder.internalError("Failed to update interview status");
    }
  }

  private toEventType(
    from: InterviewStatus,
    to: InterviewStatus,
  ): InterviewEventType {
    if (to === InterviewStatus.CANCELLED) {
      return InterviewEventType.CANCELLED;
    }
    if (from === InterviewStatus.INVITED && to === InterviewStatus.SCHEDULED) {
      return InterviewEventType.ACCEPTED;
    }
    if (to === InterviewStatus.COMPLETED) {
      return InterviewEventType.COMPLETED;
    }
    return InterviewEventType.RESCHEDULED;
  }
}
