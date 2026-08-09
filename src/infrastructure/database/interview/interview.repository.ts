import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { InterviewEntity } from "./interview.entity";
import { InterviewEventEntity } from "./interview-event.entity";
import { InterviewParticipantEntity } from "./interview-participant.entity";
import { Interview } from "@/domain/interview/entities/interview.entity";
import { InterviewEvent } from "@/domain/interview/entities/interview-event.entity";
import { InterviewParticipant } from "@/domain/interview/entities/interview-participant.entity";
import { TypeOrmBaseRepository } from "../base";
import {
  InterviewStatus,
  InterviewType,
  InterviewEventType,
  InterviewParty,
  InterviewRsvpStatus,
  Collections,
} from "@/common";

export interface InterviewSearchParams {
  companyId?: string;
  companyName?: string;
  candidateId?: string;
  participantProfileId?: string;
  participantParty?: InterviewParty;
  status?: InterviewStatus;
  type?: InterviewType;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

@Injectable()
export class InterviewRepository extends TypeOrmBaseRepository<InterviewEntity> {
  constructor(
    @InjectRepository(InterviewEntity)
    private readonly interviewRepo: Repository<InterviewEntity>,
    @InjectRepository(InterviewEventEntity)
    private readonly eventRepo: Repository<InterviewEventEntity>,
    @InjectRepository(InterviewParticipantEntity)
    private readonly participantRepo: Repository<InterviewParticipantEntity>,
  ) {
    super(interviewRepo);
  }

  async findByIdDomain(id: string): Promise<Interview | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(domain: Interview): Promise<Interview> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async save(domain: Interview): Promise<Interview> {
    const props = domain.snapshot();
    const entity = await this.interviewRepo.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Interview not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.interviewRepo.save(entity);
    return this.toDomain(saved);
  }

  async search(
    params: InterviewSearchParams,
  ): Promise<{ items: InterviewEntity[]; total: number }> {
    const qb = this.interviewRepo.createQueryBuilder("i");

    if (params.status) {
      qb.andWhere("i.status = :status", { status: params.status });
    }
    if (params.type) {
      qb.andWhere("i.type = :type", { type: params.type });
    }
    if (params.from) {
      qb.andWhere("i.scheduled_at >= :from", { from: params.from });
    }
    if (params.to) {
      qb.andWhere("i.scheduled_at <= :to", { to: params.to });
    }

    const scopes: string[] = [];
    const scopeParams: Record<string, unknown> = {};
    if (params.companyId) {
      scopes.push("i.company_id = :companyId");
      scopeParams.companyId = params.companyId;
    }
    if (params.companyName) {
      qb.leftJoin(
        Collections.CLIENT_PROFILES,
        "cp",
        "cp.id = i.company_id AND cp.deleted_at IS NULL",
      );
      scopes.push("cp.company_name ILIKE :companyName");
      scopeParams.companyName = `%${params.companyName}%`;
    }
    if (params.candidateId) {
      scopes.push("i.candidate_id = :candidateId");
      scopeParams.candidateId = params.candidateId;
    }
    if (params.participantProfileId) {
      qb.leftJoin(
        Collections.INTERVIEW_PARTICIPANTS,
        "ip",
        "ip.interview_id = i.id AND ip.deleted_at IS NULL",
      );
      if (params.participantParty) {
        scopes.push(
          "(ip.profile_id = :participantProfileId AND ip.party = :participantParty)",
        );
        scopeParams.participantProfileId = params.participantProfileId;
        scopeParams.participantParty = params.participantParty;
      } else {
        scopes.push("ip.profile_id = :participantProfileId");
        scopeParams.participantProfileId = params.participantProfileId;
      }
    }
    if (scopes.length > 0) {
      qb.andWhere(`(${scopes.join(" OR ")})`, scopeParams);
    }

    qb.orderBy("i.scheduled_at", "ASC");

    const total = await qb.clone().getCount();
    const items = await qb
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getMany();

    return { items, total };
  }

  async addEvent(input: {
    interviewId: string;
    eventType: InterviewEventType;
    fromStatus?: InterviewStatus;
    toStatus?: InterviewStatus;
    actorId?: string;
    actorRole?: string;
    note?: string;
  }): Promise<InterviewEvent> {
    const entity = await this.eventRepo.save(
      this.eventRepo.create({
        interview_id: input.interviewId,
        event_type: input.eventType,
        from_status: input.fromStatus,
        to_status: input.toStatus,
        actor_id: input.actorId,
        actor_role: input.actorRole,
        note: input.note,
      }),
    );
    return this.toDomainEvent(entity);
  }

  async findEventsByInterviewId(
    interviewId: string,
  ): Promise<InterviewEvent[]> {
    const entities = await this.eventRepo.find({
      where: { interview_id: interviewId },
      order: { created_at: "ASC" },
    });
    return entities.map(e => this.toDomainEvent(e));
  }

  async findEventsByInterviewIds(
    interviewIds: string[],
  ): Promise<InterviewEvent[]> {
    if (interviewIds.length === 0) return [];
    const entities = await this.eventRepo
      .createQueryBuilder("event")
      .where("event.interview_id IN (:...interviewIds)", { interviewIds })
      .orderBy("event.created_at", "ASC")
      .getMany();
    return entities.map(e => this.toDomainEvent(e));
  }

  async addParticipant(input: {
    interviewId: string;
    party: InterviewParty;
    profileId: string;
    rsvpStatus?: InterviewRsvpStatus;
    note?: string;
  }): Promise<InterviewParticipant> {
    const existing = await this.participantRepo.findOne({
      where: {
        interview_id: input.interviewId,
        party: input.party,
        profile_id: input.profileId,
      },
    });
    if (existing) {
      return this.toDomainParticipant(existing);
    }
    const entity = await this.participantRepo.save(
      this.participantRepo.create({
        interview_id: input.interviewId,
        party: input.party,
        profile_id: input.profileId,
        rsvp_status: input.rsvpStatus ?? InterviewRsvpStatus.INVITED,
        note: input.note,
      }),
    );
    return this.toDomainParticipant(entity);
  }

  async addParticipants(
    inputs: Array<{
      interviewId: string;
      party: InterviewParty;
      profileId: string;
      rsvpStatus?: InterviewRsvpStatus;
      note?: string;
    }>,
  ): Promise<InterviewParticipant[]> {
    const created: InterviewParticipant[] = [];
    for (const input of inputs) {
      created.push(await this.addParticipant(input));
    }
    return created;
  }

  async findParticipantsByInterviewId(
    interviewId: string,
  ): Promise<InterviewParticipant[]> {
    const entities = await this.participantRepo.find({
      where: { interview_id: interviewId },
      order: { created_at: "ASC" },
    });
    return entities.map(e => this.toDomainParticipant(e));
  }

  async findParticipantsByInterviewIds(
    interviewIds: string[],
  ): Promise<InterviewParticipant[]> {
    if (interviewIds.length === 0) return [];
    const entities = await this.participantRepo
      .createQueryBuilder("p")
      .where("p.interview_id IN (:...interviewIds)", { interviewIds })
      .orderBy("p.created_at", "ASC")
      .getMany();
    return entities.map(e => this.toDomainParticipant(e));
  }

  async findParticipantById(id: string): Promise<InterviewParticipant | null> {
    const entity = await this.participantRepo.findOne({ where: { id } });
    return entity ? this.toDomainParticipant(entity) : null;
  }

  async findParticipantByInterviewAndProfile(
    interviewId: string,
    profileId: string,
  ): Promise<InterviewParticipant | null> {
    const entity = await this.participantRepo.findOne({
      where: { interview_id: interviewId, profile_id: profileId },
    });
    return entity ? this.toDomainParticipant(entity) : null;
  }

  async updateParticipant(
    participant: InterviewParticipant,
  ): Promise<InterviewParticipant> {
    const props = participant.snapshot();
    const entity = await this.participantRepo.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Interview participant not found");
    Object.assign(entity, this.toPersistenceParticipant(participant));
    const saved = await this.participantRepo.save(entity);
    return this.toDomainParticipant(saved);
  }

  toPersistence(domain: Interview): Partial<InterviewEntity> {
    const props = domain.snapshot();
    return {
      application_id: props.application_id,
      job_id: props.job_id,
      company_id: props.company_id,
      candidate_id: props.candidate_id,
      type: props.type,
      status: props.status,
      scheduled_at: props.scheduled_at,
      timezone: props.timezone,
      duration_minutes: props.duration_minutes,
      meeting_link: props.meeting_link,
      video_provider: props.video_provider,
      google_event_id: props.google_event_id,
      location: props.location,
      rating: props.rating,
      feedback: props.feedback,
      reschedule_count: props.reschedule_count,
      proposed_reschedule_at: props.proposed_reschedule_at,
      reschedule_requested_at: props.reschedule_requested_at,
      reminder_job_ids: props.reminder_job_ids,
    };
  }

  toDomain(entity: InterviewEntity): Interview {
    return Interview.fromPersistence({
      id: entity.id,
      application_id: entity.application_id,
      job_id: entity.job_id,
      company_id: entity.company_id,
      candidate_id: entity.candidate_id,
      type: entity.type,
      status: entity.status,
      scheduled_at: entity.scheduled_at,
      timezone: entity.timezone,
      duration_minutes: entity.duration_minutes,
      meeting_link: entity.meeting_link,
      video_provider: entity.video_provider,
      google_event_id: entity.google_event_id,
      location: entity.location,
      rating: entity.rating,
      feedback: entity.feedback,
      reschedule_count: entity.reschedule_count,
      proposed_reschedule_at: entity.proposed_reschedule_at,
      reschedule_requested_at: entity.reschedule_requested_at,
      reminder_job_ids: entity.reminder_job_ids ?? [],
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  private toDomainEvent(entity: InterviewEventEntity): InterviewEvent {
    return InterviewEvent.fromPersistence({
      id: entity.id,
      interview_id: entity.interview_id,
      event_type: entity.event_type,
      from_status: entity.from_status,
      to_status: entity.to_status,
      actor_id: entity.actor_id,
      actor_role: entity.actor_role,
      note: entity.note,
      created_at: entity.created_at,
    });
  }

  private toPersistenceParticipant(
    domain: InterviewParticipant,
  ): Partial<InterviewParticipantEntity> {
    const props = domain.snapshot();
    return {
      interview_id: props.interview_id,
      party: props.party,
      profile_id: props.profile_id,
      rsvp_status: props.rsvp_status,
      note: props.note,
      responded_at: props.responded_at,
    };
  }

  private toDomainParticipant(
    entity: InterviewParticipantEntity,
  ): InterviewParticipant {
    return InterviewParticipant.fromPersistence({
      id: entity.id,
      interview_id: entity.interview_id,
      party: entity.party,
      profile_id: entity.profile_id,
      rsvp_status: entity.rsvp_status,
      note: entity.note,
      responded_at: entity.responded_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
