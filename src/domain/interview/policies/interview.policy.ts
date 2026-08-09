import { Injectable } from "@nestjs/common";
import { InterviewStatus, InterviewParty } from "@/common";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { Interview } from "../entities/interview.entity";
import { InterviewEvent } from "../entities/interview-event.entity";
import { InterviewParticipant } from "../entities/interview-participant.entity";
import {
  InterviewData,
  InterviewCandidateSummary,
  InterviewJobSummary,
  InterviewParticipantData,
} from "../interface/interview.interface";
import { ClientProfile } from "@/domain/client-profile/entities/client-profile.entity";

/**
 * State-machine rules for interview status transitions.
 * INVITED is owned by the candidates (accept / decline), everything else
 * after scheduling is driven by the client (complete / cancel).
 */
@Injectable()
export class InterviewPolicy {
  canTransition(from: InterviewStatus, to: InterviewStatus): boolean {
    const transitions: Record<InterviewStatus, InterviewStatus[]> = {
      [InterviewStatus.INVITED]: [
        InterviewStatus.SCHEDULED,
        InterviewStatus.CANCELLED,
      ],
      [InterviewStatus.SCHEDULED]: [
        InterviewStatus.COMPLETED,
        InterviewStatus.CANCELLED,
      ],
      [InterviewStatus.COMPLETED]: [],
      [InterviewStatus.CANCELLED]: [],
    };
    return transitions[from]?.includes(to) ?? false;
  }
}

/**
 * View rules for what each party may see on an interview.
 * - Talent view: the job, the client's company and the other participants.
 * - Client view: the candidate summaries and the panel.
 * - Admin view: both sides.
 */
@Injectable()
export class InterviewViewService {
  constructor(
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async forTalent(
    interview: Interview,
    events: InterviewEvent[],
    participants: InterviewParticipant[] = [],
  ): Promise<InterviewData> {
    const [participantsData, jobMap] = await Promise.all([
      this.toParticipantSummaries(participants),
      this.toJobSummaries([interview]),
    ]);
    return {
      ...interview.toJSON(),
      events: events.map(e => e.toJSON()),
      participants: participantsData,
      job: jobMap.get(interview.id),
    };
  }

  async forClient(
    interview: Interview,
    events: InterviewEvent[],
    participants: InterviewParticipant[] = [],
  ): Promise<InterviewData> {
    const [participantsData, candidateMap] = await Promise.all([
      this.toParticipantSummaries(participants),
      this.toCandidateSummaries([interview]),
    ]);
    return {
      ...interview.toJSON(),
      events: events.map(e => e.toJSON()),
      participants: participantsData,
      candidate: candidateMap.get(interview.id),
    };
  }

  async forAdmin(
    interview: Interview,
    events: InterviewEvent[],
    participants: InterviewParticipant[] = [],
  ): Promise<InterviewData> {
    const [participantsData, jobMap, candidateMap] = await Promise.all([
      this.toParticipantSummaries(participants),
      this.toJobSummaries([interview]),
      this.toCandidateSummaries([interview]),
    ]);
    return {
      ...interview.toJSON(),
      events: events.map(e => e.toJSON()),
      participants: participantsData,
      job: jobMap.get(interview.id),
      candidate: candidateMap.get(interview.id),
    };
  }

  /**
   * Renders a batch of interviews for a list or calendar response. All
   * profiles, users, jobs and companies backing the interviews are resolved
   * with a handful of batched queries instead of one query per interview.
   */
  async renderList(
    interviews: Interview[],
    eventMap: Map<string, InterviewEvent[]>,
    participantMap: Map<string, InterviewParticipant[]>,
    view: "talent" | "client" | "admin",
    jobSummaryMap?: Map<string, InterviewJobSummary>,
  ): Promise<InterviewData[]> {
    if (interviews.length === 0) return [];
    const participants = interviews.flatMap(
      interview => participantMap.get(interview.id) ?? [],
    );
    const [participantsData, jobMap, candidateMap] = await Promise.all([
      this.toParticipantSummaries(participants),
      jobSummaryMap ?? this.toJobSummaries(interviews),
      this.toCandidateSummaries(interviews),
    ]);
    const participantsByInterview = new Map<
      string,
      InterviewParticipantData[]
    >();
    for (const participant of participantsData) {
      const list = participantsByInterview.get(participant.interviewId) ?? [];
      list.push(participant);
      participantsByInterview.set(participant.interviewId, list);
    }
    return interviews.map(interview => {
      const base: InterviewData = {
        ...interview.toJSON(),
        events: (eventMap.get(interview.id) ?? []).map(e => e.toJSON()),
        participants: participantsByInterview.get(interview.id) ?? [],
      };
      if (view === "client") {
        return { ...base, candidate: candidateMap.get(interview.id) };
      }
      if (view === "admin") {
        return {
          ...base,
          job: jobMap.get(interview.id),
          candidate: candidateMap.get(interview.id),
        };
      }
      return { ...base, job: jobMap.get(interview.id) };
    });
  }

  /**
   * True when the caller's client profile belongs to the same company that
   * owns the interview, i.e. the caller is another client team member.
   */
  async isSameCompanyClient(
    callerClient: ClientProfile,
    interview: Interview,
  ): Promise<boolean> {
    if (interview.company_id === callerClient.id) return true;
    const owner = await this.clientProfileRepo.findById(interview.company_id);
    return (
      !!owner &&
      owner.company_name.toLowerCase() ===
        callerClient.company_name.toLowerCase()
    );
  }

  /**
   * Resolves all participant profile summaries with three queries total
   * (talent profiles, client profiles, users) regardless of participant count.
   */
  async toParticipantSummaries(
    participants: InterviewParticipant[],
  ): Promise<InterviewParticipantData[]> {
    if (participants.length === 0) return [];
    const talentIds = [
      ...new Set(
        participants
          .filter(p => p.party === InterviewParty.TALENT)
          .map(p => p.profile_id),
      ),
    ];
    const clientIds = [
      ...new Set(
        participants
          .filter(p => p.party === InterviewParty.CLIENT)
          .map(p => p.profile_id),
      ),
    ];
    const [talentEntities, clientEntities] = await Promise.all([
      this.talentProfileRepo.findByIds(talentIds),
      this.clientProfileRepo.findByIds(clientIds),
    ]);
    const talentBy = new Map(talentEntities.map(t => [t.id, t]));
    const clientBy = new Map(clientEntities.map(c => [c.id, c]));
    const userEmails = await this.resolveUserEmails([
      ...talentEntities.map(t => t.user_id),
      ...clientEntities.map(c => c.user_id),
    ]);

    return participants.map(p => {
      const base = p.toJSON();
      if (p.party === InterviewParty.TALENT) {
        const talent = talentBy.get(p.profile_id);
        if (!talent) return base;
        return {
          ...base,
          profile: {
            id: talent.id,
            firstName: talent.first_name,
            lastName: talent.last_name,
            professionalTitle: talent.professional_title,
            avatarUrl: talent.avatar_url,
            email: userEmails.get(talent.user_id),
          },
        };
      }
      const client = clientBy.get(p.profile_id);
      if (!client) return base;
      return {
        ...base,
        profile: {
          id: client.id,
          firstName: client.contact_first_name,
          lastName: client.contact_last_name,
          companyName: client.company_name,
          avatarUrl: client.logo_url,
          email: userEmails.get(client.user_id),
        },
      };
    });
  }

  /**
   * Resolves job summaries for a batch of interviews with two queries
   * (jobs + owning client companies) regardless of interview count.
   */
  async toJobSummaries(
    interviews: Interview[],
  ): Promise<Map<string, InterviewJobSummary>> {
    const result = new Map<string, InterviewJobSummary>();
    if (interviews.length === 0) return result;
    const jobIds = [...new Set(interviews.map(i => i.job_id))];
    const jobs = await this.jobRepo.findByIdsDomain(jobIds);
    const companyIds = [...new Set(jobs.map(j => j.clientId))];
    const clientEntities = await this.clientProfileRepo.findByIds(companyIds);
    const companyBy = new Map(clientEntities.map(c => [c.id, c.company_name]));
    const jobBy = new Map(jobs.map(j => [j.id, j]));
    for (const interview of interviews) {
      const job = jobBy.get(interview.job_id);
      if (!job) continue;
      result.set(interview.id, {
        id: job.id ?? "",
        title: job.title,
        companyName: companyBy.get(job.clientId) ?? "",
      });
    }
    return result;
  }

  /**
   * Resolves candidate summaries for a batch of interviews with two queries
   * (talent profiles + users) regardless of interview count.
   */
  async toCandidateSummaries(
    interviews: Interview[],
  ): Promise<Map<string, InterviewCandidateSummary>> {
    const result = new Map<string, InterviewCandidateSummary>();
    if (interviews.length === 0) return result;
    const talentIds = [...new Set(interviews.map(i => i.candidate_id))];
    const talentEntities = await this.talentProfileRepo.findByIds(talentIds);
    const userEmails = await this.resolveUserEmails(
      talentEntities.map(t => t.user_id),
    );
    const talentBy = new Map(talentEntities.map(t => [t.id, t]));
    for (const interview of interviews) {
      const talent = talentBy.get(interview.candidate_id);
      if (!talent) continue;
      result.set(interview.id, {
        id: talent.id,
        firstName: talent.first_name,
        lastName: talent.last_name,
        professionalTitle: talent.professional_title,
        avatarUrl: talent.avatar_url,
        email: userEmails.get(talent.user_id),
      });
    }
    return result;
  }

  private async resolveUserEmails(
    userIds: string[],
  ): Promise<Map<string, string | undefined>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return new Map();
    const users = await this.userRepo.findByIdsDomain(ids);
    return new Map(users.map(u => [u.id, u.email]));
  }
}
