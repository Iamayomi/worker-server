import { Injectable } from "@nestjs/common";
import { In } from "typeorm";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  InterviewStatus,
  InterviewEventType,
  InterviewParty,
  InterviewRsvpStatus,
} from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { InterviewViewService } from "../policies/interview.policy";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  InterviewData,
  ScheduleInterviewInput,
} from "../interface/interview.interface";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ClientProfile } from "@/infrastructure/database/client-profile/client-profile.entity";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { TalentProfile } from "@/infrastructure/database/talent-profile/talent-profile.entity";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import { GoogleCalendarService } from "@/infrastructure/google/google-calendar.service";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PlanType, FeatureType, VideoProvider } from "@/common";
import { Interview } from "../entities/interview.entity";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/common";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { MicrosoftCalendarService } from "@/infrastructure/microsoft/microsoft-calendar.service";

/**
 * ScheduleInterviewUseCase
 * Client (recruiter / company) schedules a new interview for an application.
 * One interview can invite multiple talents (the primary candidate plus
 * additional candidates) and multiple client team members (interviewers).
 * The interview is created in INVITED status and waits for the candidates to
 * respond.
 */
@Injectable()
export class ScheduleInterviewUseCase {
  private readonly logger = new StructuredLogger(ScheduleInterviewUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly userRepo: UserRepository,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly planGuardService: PlanGuardUseCase,
    private readonly viewService: InterviewViewService,
    private readonly notificationHandler: NotificationHandler,
    private readonly queueService: QueueService,
    private readonly videoProviderService: MicrosoftCalendarService,
  ) {}

  async execute(
    data: ScheduleInterviewInput,
  ): Promise<IApiResponse<InterviewData>> {
    try {
      const application = await this.applicationRepo.findByIdDomain(
        data.applicationId,
      );
      if (!application) {
        return ResponseBuilder.error(createNotFoundError("Application", "id"));
      }

      const job = await this.jobRepo.findByIdDomain(application.job_id);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      const talentIds = await this.resolveCandidateIds(
        application.job_id,
        application.talent_profile_id,
        data.candidateIds,
      );
      if (talentIds === null) {
        return ResponseBuilder.error(
          "One or more candidates have not applied to this job",
        );
      }

      const interviewerIds = await this.resolveInterviewerIds(
        data.interviewerIds,
      );

      let meetingLink = data.meetingLink;
      let videoProvider: VideoProvider | undefined;
      let googleEventId: string | undefined;
      const selectedProvider =
        data.videoProvider ??
        (data.createMeetLink ? VideoProvider.GOOGLE_MEET : undefined);

      if (selectedProvider) {
        const featureMap: Record<VideoProvider, FeatureType> = {
          [VideoProvider.GOOGLE_MEET]: FeatureType.ALLOWS_GOOGLE_MEET,
          [VideoProvider.MICROSOFT_TEAMS]: FeatureType.ALLOWS_MICROSOFT_TEAMS,
          [VideoProvider.ZOOM]: FeatureType.ALLOWS_ZOOM,
        };
        const feature = featureMap[selectedProvider];
        if (!feature) {
          return ResponseBuilder.error(
            `Unknown video provider: ${selectedProvider}`,
          );
        }
        const gateMessage = await this.planGuardService.requireFeature(
          data.userId,
          feature,
          `${selectedProvider} video interviews`,
        );
        if (gateMessage) {
          return ResponseBuilder.error(gateMessage);
        }
        try {
          if (selectedProvider === VideoProvider.GOOGLE_MEET) {
            const result = await this.createMeetEvent(
              data,
              job.title,
              talentIds,
              interviewerIds,
            );
            meetingLink = result.hangoutLink;
            googleEventId = result.eventId;
          } else {
            const attendees = await this.resolveAttendees(
              talentIds,
              interviewerIds,
            );
            const result = await this.videoProviderService.createEvent(
              selectedProvider,
              {
                userId: data.userId,
                summary: `${job.title} - Interview`,
                description: data.note,
                startTime: data.scheduledAt,
                endTime: new Date(
                  data.scheduledAt.getTime() + data.durationMinutes * 60000,
                ),
                timezone: data.timezone,
                attendees,
              },
            );
            meetingLink = result.meetingLink;
            googleEventId = result.eventId;
          }
          videoProvider = selectedProvider;
        } catch (error) {
          this.logger.error(
            `${selectedProvider} meeting generation failed`,
            error,
          );
          return ResponseBuilder.error(
            `Could not create a ${selectedProvider} meeting. Connect that provider in Settings and try again.`,
          );
        }
      }

      const interview = await this.interviewRepo.createFromDomain(
        Interview.create({
          application_id: data.applicationId,
          job_id: application.job_id,
          company_id: job.clientId,
          candidate_id: application.talent_profile_id,
          type: data.type,
          status: InterviewStatus.INVITED,
          scheduled_at: data.scheduledAt,
          timezone: data.timezone,
          duration_minutes: data.durationMinutes,
          meeting_link: meetingLink,
          video_provider: videoProvider,
          google_event_id: googleEventId,
          location: data.location,
        }),
      );

      await this.interviewRepo.addParticipants([
        ...talentIds.map(profileId => ({
          interviewId: interview.id,
          party: InterviewParty.TALENT,
          profileId,
          rsvpStatus: InterviewRsvpStatus.INVITED,
        })),
        ...interviewerIds.map(profileId => ({
          interviewId: interview.id,
          party: InterviewParty.CLIENT,
          profileId,
          rsvpStatus: InterviewRsvpStatus.ACCEPTED,
        })),
      ]);

      await this.interviewRepo.addEvent({
        interviewId: interview.id,
        eventType: InterviewEventType.CREATED,
        actorRole: "client",
        note: data.note,
      });

      await this.notifyInvitees(interview.id, talentIds, job.title);

      await this.scheduleReminder(interview.id, data.scheduledAt);

      this.logger.info("Interview scheduled", {
        interviewId: interview.id,
        candidateCount: talentIds.length,
        interviewerCount: interviewerIds.length,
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

      return ResponseBuilder.success(
        result,
        "Interview scheduled successfully",
      );
    } catch (error) {
      this.logger.error("Schedule interview failed", error);
      return ResponseBuilder.internalError("Failed to schedule interview");
    }
  }

  /**
   * Builds the full talent participant list: the primary candidate plus any
   * additional candidates. Each additional candidate must have applied to the
   * same job. Returns null when any additional candidate is not an applicant.
   */
  private async resolveCandidateIds(
    jobId: string,
    primaryCandidateId: string,
    candidateIds?: string[],
  ): Promise<string[] | null> {
    const ids = new Set<string>([primaryCandidateId]);
    if (candidateIds?.length) {
      const toValidate = candidateIds.filter(id => !ids.has(id));
      if (toValidate.length > 0) {
        const applied = new Set(
          await this.applicationRepo.findAppliedTalentProfileIdsByJob(
            jobId,
            toValidate,
          ),
        );
        for (const candidateId of toValidate) {
          if (!applied.has(candidateId)) return null;
          ids.add(candidateId);
        }
      }
    }
    return Array.from(ids);
  }

  private async resolveInterviewerIds(
    interviewerIds?: string[],
  ): Promise<string[]> {
    if (!interviewerIds?.length) return [];
    const existing = await this.clientProfileRepo.findByIds(interviewerIds);
    const existingIds = new Set(existing.map(c => c.id));
    return interviewerIds.filter(id => existingIds.has(id));
  }

  /**
   * Creates a Google Calendar event with a Google Meet conference for the
   * scheduled interview and returns the hangout link.
   */
  private async createMeetEvent(
    data: ScheduleInterviewInput,
    jobTitle: string,
    talentProfileIds: string[],
    interviewerProfileIds: string[],
  ) {
    const attendees = await this.resolveAttendees(
      talentProfileIds,
      interviewerProfileIds,
    );
    const endTime = new Date(
      data.scheduledAt.getTime() + data.durationMinutes * 60 * 1000,
    );
    return this.googleCalendarService.createMeetEvent({
      userId: data.userId,
      summary: `${jobTitle} - Interview`,
      description: data.note ?? undefined,
      startTime: data.scheduledAt,
      endTime,
      timezone: data.timezone,
      attendees,
    });
  }

  /**
   * Notifies the invited talents that an interview was scheduled.
   */
  private async notifyInvitees(
    interviewId: string,
    talentProfileIds: string[],
    jobTitle: string,
  ): Promise<void> {
    try {
      const talents = await this.talentProfileRepo.findByIds(talentProfileIds);
      for (const talent of talents) {
        await this.notificationHandler.createInAppNotification({
          userId: talent.user_id,
          category: NotificationCategory.INTERVIEW,
          title: "Interview scheduled",
          message: `You have an interview scheduled for ${jobTitle}`,
          metadata: { interviewId },
        });
      }
    } catch (error) {
      this.logger.error(
        "Failed to notify invitees about scheduled interview",
        error,
      );
    }
  }

  /**
   * Schedules a delayed in-app reminder for the interview and stores the job
   * id on the interview so it can be removed if the interview is cancelled or
   * rescheduled.
   */
  private async scheduleReminder(
    interviewId: string,
    scheduledAt: Date,
  ): Promise<void> {
    try {
      const { jobId } = await this.queueService.addInterviewReminderJob({
        interviewId,
        scheduledAt,
      });
      const interview = await this.interviewRepo.findByIdDomain(interviewId);
      if (!interview) return;
      await this.interviewRepo.save(
        interview.update({
          reminder_job_ids: [...interview.reminder_job_ids, jobId],
        }),
      );
    } catch (error) {
      this.logger.error("Failed to schedule interview reminder", error);
    }
  }

  /**
   * Resolves participant emails/names for the calendar invite from talent and
   * client profiles (via their linked user accounts).
   */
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
