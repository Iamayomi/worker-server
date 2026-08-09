import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { InterviewRepository } from "@/infrastructure/database/interview/interview.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { InterviewViewService } from "../policies/interview.policy";
import { InterviewEvent } from "../entities/interview-event.entity";
import { InterviewParticipant } from "../entities/interview-participant.entity";
import { InterviewParty, UserRole } from "@/common";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListInterviewsInput } from "../interface/interview.interface";
import { ListInterviewsData } from "../interface/interview.interface";

/**
 * ListInterviewsUseCase
 * Lists interviews for the calling user. Client team members see interviews
 * owned by their company, interviews they are a participant in, and interviews
 * they own. Candidates see interviews they are a candidate or participant of.
 * Admins see every interview and may filter by company name.
 */
@Injectable()
export class ListInterviewsUseCase {
  private readonly logger = new StructuredLogger(ListInterviewsUseCase.name);

  constructor(
    private readonly interviewRepo: InterviewRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly userRepo: UserRepository,
    private readonly viewService: InterviewViewService,
  ) {}

  async execute(
    data: ListInterviewsInput,
  ): Promise<IApiResponse<ListInterviewsData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      const isAdmin =
        !!user &&
        user.roles.some(role =>
          [UserRole.SUPER_ADMIN, UserRole.ADMIN].includes(role),
        );

      if (isAdmin) {
        return this.listAll(data);
      }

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

      const { items, total } = await this.interviewRepo.search({
        companyId: isClient ? client.id : undefined,
        companyName: isClient ? client.company_name : undefined,
        candidateId: isClient ? undefined : talent.id,
        participantProfileId: isClient ? client.id : talent.id,
        participantParty: isClient
          ? InterviewParty.CLIENT
          : InterviewParty.TALENT,
        status: data.status,
        type: data.type,
        from: data.from,
        to: data.to,
        page: data.page,
        limit: data.limit,
      });

      const interviews = items.map(e => this.interviewRepo.toDomain(e));

      const [eventMap, participantMap] = await Promise.all([
        this.loadEvents(interviews.map(i => i.id)),
        this.loadParticipants(interviews.map(i => i.id)),
      ]);

      const results = await this.viewService.renderList(
        interviews,
        eventMap,
        participantMap,
        isClient ? "client" : "talent",
      );

      return ResponseBuilder.success(
        {
          interviews: results,
          pagination: {
            page: data.page,
            limit: data.limit,
            total,
            totalPages: Math.ceil(total / data.limit),
            hasNext: data.page < Math.ceil(total / data.limit),
            hasPrevious: data.page > 1,
          },
        },
        "Interviews retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List interviews failed", error);
      return ResponseBuilder.internalError("Failed to list interviews");
    }
  }

  /**
   * Admin view: every interview, optionally filtered by company name. Renders
   * both the job and the candidate so admins get both sides of the interview.
   */
  private async listAll(
    data: ListInterviewsInput,
  ): Promise<IApiResponse<ListInterviewsData>> {
    const { items, total } = await this.interviewRepo.search({
      companyName: data.companyName,
      status: data.status,
      type: data.type,
      from: data.from,
      to: data.to,
      page: data.page,
      limit: data.limit,
    });

    const interviews = items.map(e => this.interviewRepo.toDomain(e));

    const [eventMap, participantMap] = await Promise.all([
      this.loadEvents(interviews.map(i => i.id)),
      this.loadParticipants(interviews.map(i => i.id)),
    ]);

    const results = await this.viewService.renderList(
      interviews,
      eventMap,
      participantMap,
      "admin",
    );

    const totalPages = Math.ceil(total / data.limit);

    return ResponseBuilder.success(
      {
        interviews: results,
        pagination: {
          page: data.page,
          limit: data.limit,
          total,
          totalPages,
          hasNext: data.page < totalPages,
          hasPrevious: data.page > 1,
        },
      },
      "Interviews retrieved successfully",
    );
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
