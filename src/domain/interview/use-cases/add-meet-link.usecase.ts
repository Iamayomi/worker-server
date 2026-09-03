import { Injectable } from "@nestjs/common";
import { In } from "typeorm";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewParty, InterviewStatus } from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ClientProfile } from "@/infrastructure/database/client-profile/client-profile.entity";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { TalentProfile } from "@/infrastructure/database/talent-profile/talent-profile.entity";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import { GoogleCalendarService } from "@/infrastructure/google-calendar/google-calendar.service";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { PlanType } from "@/common";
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
 * AddMeetLinkUseCase
 * Client-owned interviews of type video_call can request a Google Meet link
 * after scheduling (e.g. when the interview was created without one). The
 * event is created on the owning client's Google Calendar.
 */
@Injectable()
export class AddMeetLinkUseCase {
  private readonly logger = new StructuredLogger(AddMeetLinkUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly userRepo: UserRepository,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly planGuardService: PlanGuardService,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: InterviewActionInput,
  ): Promise<IApiResponse<InterviewData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        data.userId,
        PlanType.PRO,
        "Google Meet video interviews",
      );
      if (gateMessage) {
        return ResponseBuilder.error({
          message: gateMessage,
          code: "PLAN_REQUIRED",
          statusCode: 402,
        });
      }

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

      if (interview.meeting_link) {
        return ResponseBuilder.error(
          "This interview already has a meeting link",
        );
      }

      if (
        interview.status === InterviewStatus.CANCELLED ||
        interview.status === InterviewStatus.COMPLETED
      ) {
        return ResponseBuilder.error(
          "Cannot add a meeting link to a cancelled or completed interview",
        );
      }

      const participants =
        await this.interviewRepo.findParticipantsByInterviewId(interview.id);
      const talentIds = participants
        .filter(p => p.party === InterviewParty.TALENT)
        .map(p => p.profile_id);
      const interviewerIds = participants
        .filter(p => p.party === InterviewParty.CLIENT)
        .map(p => p.profile_id);

      const attendees = await this.resolveAttendees(talentIds, interviewerIds);
      const endTime = new Date(
        interview.scheduled_at.getTime() +
          interview.duration_minutes * 60 * 1000,
      );

      const result = await this.googleCalendarService.createMeetEvent({
        userId: data.userId,
        summary: "Interview",
        startTime: interview.scheduled_at,
        endTime,
        timezone: interview.timezone,
        attendees,
      });

      const updated = interview.update({
        meeting_link: result.hangoutLink,
        video_provider: "google_meet",
        google_event_id: result.eventId,
      });
      const saved = await this.interviewRepo.save(updated);

      const [events, savedParticipants] = await Promise.all([
        this.interviewRepo.findEventsByInterviewId(interview.id),
        this.interviewRepo.findParticipantsByInterviewId(interview.id),
      ]);
      const rendered = await this.viewService.forClient(
        saved,
        events,
        savedParticipants,
      );

      return ResponseBuilder.success(
        rendered,
        "Google Meet link created successfully",
      );
    } catch (error) {
      this.logger.error("Add meet link failed", error);
      return ResponseBuilder.error(
        "Could not create a Google Meet link. Connect your Google Calendar in Settings and try again.",
      );
    }
  }

  private async resolveAttendees(
    talentProfileIds: string[],
    interviewerProfileIds: string[],
  ): Promise<Array<{ email: string; displayName?: string }>> {
    const attendees: Array<{ email: string; displayName?: string }> = [];
    const [talentProfiles, clientProfiles] = await Promise.all([
      talentProfileIds.length
        ? this.talentProfileRepo.findMany({
            where: { id: In(talentProfileIds) },
          })
        : Promise.resolve<TalentProfile[]>([]),
      interviewerProfileIds.length
        ? this.clientProfileRepo.findMany({
            where: { id: In(interviewerProfileIds) },
          })
        : Promise.resolve<ClientProfile[]>([]),
    ]);

    const userIds = [
      ...talentProfiles.map(p => p.user_id),
      ...clientProfiles.map(p => p.user_id),
    ];
    const users = await this.userRepo.findByIdsDomain(userIds);
    const userById = new Map<string, DomainUser>();
    for (const user of users) {
      if (user.id) userById.set(user.id, user);
    }

    for (const profile of talentProfiles) {
      const user = userById.get(profile.user_id);
      if (user?.email) {
        attendees.push({
          email: user.email,
          displayName: `${profile.first_name} ${profile.last_name}`.trim(),
        });
      }
    }
    for (const profile of clientProfiles) {
      const user = userById.get(profile.user_id);
      if (user?.email) {
        attendees.push({
          email: user.email,
          displayName:
            `${profile.contact_first_name} ${profile.contact_last_name}`.trim(),
        });
      }
    }
    return attendees;
  }
}
