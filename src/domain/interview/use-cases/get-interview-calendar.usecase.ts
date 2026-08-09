import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  InterviewStatus,
  InterviewType,
  InterviewParty,
  buildCalendarLinks,
} from "@/common";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { InterviewViewService } from "../policies/interview.policy";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { InterviewCalendarData } from "../interface/interview.interface";
import { InterviewEvent } from "../entities/interview-event.entity";
import { InterviewParticipant } from "../entities/interview-participant.entity";
import { Interview } from "../entities/interview.entity";

export interface InterviewCalendarInput {
  userId: string;
  status?: InterviewStatus;
  type?: InterviewType;
  from?: Date;
  to?: Date;
  limit: number;
}

/**
 * GetInterviewCalendarUseCase
 * Returns upcoming interviews for the calling user together with
 * Google / Outlook deep links and a combined .ics payload.
 */
@Injectable()
export class GetInterviewCalendarUseCase {
  private readonly logger = new StructuredLogger(
    GetInterviewCalendarUseCase.name,
  );

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: InterviewCalendarInput,
  ): Promise<IApiResponse<InterviewCalendarData>> {
    try {
      const [client, talent] = await Promise.all([
        this.clientProfileRepo.findByUserId(data.userId),
        this.talentProfileRepo.findByUserId(data.userId),
      ]);

      if (!client && !talent) {
        return ResponseBuilder.error(
          createNotFoundError("User profile", "userId"),
        );
      }

      const isClient = !!client;

      const { items } = await this.interviewRepo.search({
        companyId: isClient ? client.id : undefined,
        companyName: isClient ? client.company_name : undefined,
        candidateId: isClient ? undefined : talent.id,
        participantProfileId: isClient ? client.id : talent.id,
        participantParty: isClient
          ? InterviewParty.CLIENT
          : InterviewParty.TALENT,
        status: data.status ?? InterviewStatus.SCHEDULED,
        type: data.type,
        from: data.from ?? new Date(),
        to: data.to,
        page: 1,
        limit: data.limit,
      });

      const interviews = items.map(e => this.interviewRepo.toDomain(e));

      const [eventMap, participantMap, jobSummaryMap] = await Promise.all([
        this.loadEvents(interviews.map(i => i.id)),
        this.loadParticipants(interviews.map(i => i.id)),
        this.viewService.toJobSummaries(interviews),
      ]);

      const renderedItems = await this.viewService.renderList(
        interviews,
        eventMap,
        participantMap,
        isClient ? "client" : "talent",
        jobSummaryMap,
      );

      const icsParts: string[] = [];
      const rendered: ReturnType<Interview["toJSON"]>[] = [];

      for (let i = 0; i < interviews.length; i++) {
        const interview = interviews[i];
        const item = renderedItems[i];

        const jobTitle = jobSummaryMap.get(interview.id)?.title ?? "Interview";
        const calendar = buildCalendarLinks({
          title: `${jobTitle} - ${isClient ? "Interview" : this.toTalentName(interview)}`,
          description: interview.meeting_link
            ? `Meeting link: ${interview.meeting_link}`
            : undefined,
          location: interview.location,
          start: interview.scheduled_at,
          durationMinutes: interview.duration_minutes,
        });
        const bodyLines = calendar.ics.split("\r\n").slice(1, -1);
        icsParts.push(bodyLines.join("\r\n"));

        rendered.push({ ...item, calendar });
      }

      return ResponseBuilder.success(
        {
          interviews: rendered,
          ics: [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Worker//Interviews//EN",
            ...icsParts,
            "END:VCALENDAR",
          ].join("\r\n"),
        },
        "Calendar retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get interview calendar failed", error);
      return ResponseBuilder.internalError("Failed to retrieve calendar");
    }
  }

  private toTalentName(interview: Interview): string {
    return `Interview #${interview.scheduled_at.getTime()}`;
  }

  private async loadEvents(
    interviewIds: string[],
  ): Promise<Map<string, InterviewEvent[]>> {
    const events =
      await this.interviewRepo.findEventsByInterviewIds(interviewIds);
    const map = new Map<string, InterviewEvent[]>();
    for (const event of events) {
      const list = map.get(event.interview_id) ?? [];
      list.push(event);
      map.set(event.interview_id, list);
    }
    return map;
  }

  private async loadParticipants(
    interviewIds: string[],
  ): Promise<Map<string, InterviewParticipant[]>> {
    const participants =
      await this.interviewRepo.findParticipantsByInterviewIds(interviewIds);
    const map = new Map<string, InterviewParticipant[]>();
    for (const participant of participants) {
      const list = map.get(participant.interview_id) ?? [];
      list.push(participant);
      map.set(participant.interview_id, list);
    }
    return map;
  }
}
