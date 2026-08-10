import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityEventEntity } from "./community-event.entity";
import { CommunityEvent as DomainEvent } from "@/domain/community/entities/community-event.entity";
import {
  CommunityEventData,
  AuthorSummary,
} from "@/domain/community/interface/community.interface";
import { TypeOrmBaseRepository } from "../base";
import { CommunityEventStatus, EventRsvpStatus } from "@/common";

export interface CommunityEventRow {
  id: string;
  community_id: string;
  organizer_id: string;
  title: string;
  description?: string;
  event_type: string;
  location?: string;
  meet_link?: string;
  starts_at: Date;
  ends_at?: Date;
  max_attendees?: number;
  status: string;
  going_count: number;
  interested_count: number;
  reminder_sent_at?: Date;
  created_at: Date;
  updated_at: Date;
  community_name?: string;
  organizer_name?: string;
  organizer_email?: string;
  organizer_avatar?: string;
  organizer_company?: string;
  organizer_first_name?: string;
  organizer_last_name?: string;
  organizer_talent_avatar?: string;
  organizer_logo?: string;
  my_rsvp?: string | null;
}

export interface CommunityEventListParams {
  page: number;
  limit: number;
  upcoming?: boolean;
  past?: boolean;
  status?: CommunityEventStatus;
  viewerId?: string;
}

@Injectable()
export class CommunityEventRepository extends TypeOrmBaseRepository<CommunityEventEntity> {
  constructor(
    @InjectRepository(CommunityEventEntity)
    private readonly repo: Repository<CommunityEventEntity>,
  ) {
    super(repo);
  }

  async createFromDomain(domain: DomainEvent): Promise<DomainEvent> {
    const props = domain.snapshot();
    const entity = await this.create({
      community_id: props.community_id,
      organizer_id: props.organizer_id,
      title: props.title,
      description: props.description,
      event_type: props.event_type,
      location: props.location,
      meet_link: props.meet_link,
      starts_at: props.starts_at,
      ends_at: props.ends_at,
      max_attendees: props.max_attendees,
      status: props.status,
      going_count: props.going_count,
      interested_count: props.interested_count,
      reminder_sent_at: props.reminder_sent_at,
    });
    return this.toDomain(entity);
  }

  async findByIdDomain(id: string): Promise<DomainEvent | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findEventDataById(
    eventId: string,
    viewerId?: string,
  ): Promise<CommunityEventData | null> {
    const row = await this.baseListQuery(viewerId)
      .where("e.id = :eventId", { eventId })
      .getRawOne();
    return row ? this.toEventData(row) : null;
  }

  async saveDomain(domain: DomainEvent): Promise<DomainEvent> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Community event not found");
    Object.assign(entity, {
      title: props.title,
      description: props.description,
      event_type: props.event_type,
      location: props.location,
      meet_link: props.meet_link,
      starts_at: props.starts_at,
      ends_at: props.ends_at,
      max_attendees: props.max_attendees,
      status: props.status,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async setStatus(id: string, status: CommunityEventStatus): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityEventEntity)
      .set({ status })
      .where("id = :id", { id })
      .execute();
  }

  async softDeleteById(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  async incrementRsvpCount(
    eventId: string,
    field: "going_count" | "interested_count",
    delta: number,
  ): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityEventEntity)
      .set({ [field]: () => `${field} + ${delta}` })
      .where("id = :eventId", { eventId })
      .execute();
  }

  async markReminderSent(eventId: string): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityEventEntity)
      .set({ reminder_sent_at: () => "NOW()" })
      .where("id = :eventId", { eventId })
      .execute();
  }

  async listByCommunity(
    communityId: string,
    params: CommunityEventListParams,
  ): Promise<{ events: CommunityEventData[]; total: number }> {
    const qb = this.baseListQuery(params.viewerId).where(
      "e.community_id = :communityId",
      { communityId },
    );
    this.applyListFilters(qb, params);
    return this.executePaged(qb, params.page, params.limit);
  }

  async listByCommunityIds(
    communityIds: string[],
    params: CommunityEventListParams,
  ): Promise<{ events: CommunityEventData[]; total: number }> {
    if (communityIds.length === 0) {
      return { events: [], total: 0 };
    }
    const qb = this.baseListQuery(params.viewerId).where(
      "e.community_id IN (:...communityIds)",
      { communityIds },
    );
    this.applyListFilters(qb, params);
    return this.executePaged(qb, params.page, params.limit);
  }

  async findUpcomingReminderCandidates(
    windowMinutes: number,
  ): Promise<DomainEvent[]> {
    const entities = await this.repo
      .createQueryBuilder("e")
      .where("e.status = :status", { status: CommunityEventStatus.PUBLISHED })
      .andWhere("e.reminder_sent_at IS NULL")
      .andWhere("e.starts_at > NOW()")
      .andWhere(
        "e.starts_at <= NOW() + (:windowMinutes || ' minutes')::interval",
        {
          windowMinutes,
        },
      )
      .getMany();
    return entities.map(entity => this.toDomain(entity));
  }

  private applyListFilters(
    qb: ReturnType<CommunityEventRepository["baseListQuery"]>,
    params: CommunityEventListParams,
  ): void {
    qb.andWhere("e.status = :status", {
      status: params.status ?? CommunityEventStatus.PUBLISHED,
    });
    if (params.upcoming) {
      qb.andWhere("e.starts_at > NOW()");
    }
    if (params.past) {
      qb.andWhere("e.starts_at <= NOW()");
    }
  }

  private baseListQuery(viewerId?: string) {
    const qb = this.repo
      .createQueryBuilder("e")
      .innerJoin("communities", "c", "c.id = e.community_id")
      .leftJoin("users", "u", "u.id = e.organizer_id")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .select("e.id", "id")
      .addSelect("e.community_id", "community_id")
      .addSelect("e.organizer_id", "organizer_id")
      .addSelect("e.title", "title")
      .addSelect("e.description", "description")
      .addSelect("e.event_type", "event_type")
      .addSelect("e.location", "location")
      .addSelect("e.meet_link", "meet_link")
      .addSelect("e.starts_at", "starts_at")
      .addSelect("e.ends_at", "ends_at")
      .addSelect("e.max_attendees", "max_attendees")
      .addSelect("e.status", "status")
      .addSelect("e.going_count", "going_count")
      .addSelect("e.interested_count", "interested_count")
      .addSelect("e.reminder_sent_at", "reminder_sent_at")
      .addSelect("e.created_at", "created_at")
      .addSelect("e.updated_at", "updated_at")
      .addSelect("c.name", "community_name")
      .addSelect("u.email", "organizer_email")
      .addSelect("u.avatar_url", "organizer_avatar")
      .addSelect("cp.company_name", "organizer_company")
      .addSelect("tp.first_name", "organizer_first_name")
      .addSelect("tp.last_name", "organizer_last_name")
      .addSelect("tp.avatar_url", "organizer_talent_avatar")
      .addSelect("cp.logo_url", "organizer_logo");

    if (viewerId) {
      qb.leftJoin(
        "event_rsvps",
        "r",
        "r.event_id = e.id AND r.user_id = :viewerId",
        { viewerId },
      ).addSelect("r.response", "my_rsvp");
    } else {
      qb.addSelect("NULL", "my_rsvp");
    }

    return qb;
  }

  private async executePaged(
    qb: ReturnType<CommunityEventRepository["baseListQuery"]>,
    page: number,
    limit: number,
  ): Promise<{ events: CommunityEventData[]; total: number }> {
    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("e.starts_at", "ASC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { events: rows.map(row => this.toEventData(row)), total };
  }

  toEventData(row: CommunityEventRow): CommunityEventData {
    const name =
      row.organizer_company ||
      `${row.organizer_first_name ?? ""} ${row.organizer_last_name ?? ""}`.trim();
    const organizer: AuthorSummary = {
      userId: row.organizer_id,
      name: name || row.organizer_email || "Unknown",
      email: row.organizer_email,
      avatarUrl: row.organizer_company
        ? (row.organizer_logo ?? row.organizer_avatar)
        : (row.organizer_talent_avatar ?? row.organizer_avatar),
    };
    return {
      id: row.id,
      communityId: row.community_id,
      organizerId: row.organizer_id,
      title: row.title,
      description: row.description,
      eventType: row.event_type as CommunityEventData["eventType"],
      location: row.location,
      meetLink: row.meet_link,
      startsAt: new Date(row.starts_at),
      endsAt: row.ends_at ? new Date(row.ends_at) : undefined,
      maxAttendees: row.max_attendees,
      status: row.status as CommunityEventData["status"],
      goingCount: Number(row.going_count) || 0,
      interestedCount: Number(row.interested_count) || 0,
      reminderSentAt: row.reminder_sent_at
        ? new Date(row.reminder_sent_at)
        : undefined,
      communityName: row.community_name,
      organizer,
      myRsvp: (row.my_rsvp as EventRsvpStatus) ?? undefined,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  toDomain(entity: CommunityEventEntity): DomainEvent {
    return DomainEvent.fromPersistence({
      id: entity.id,
      community_id: entity.community_id,
      organizer_id: entity.organizer_id,
      title: entity.title,
      description: entity.description,
      event_type: entity.event_type,
      location: entity.location,
      meet_link: entity.meet_link,
      starts_at: entity.starts_at,
      ends_at: entity.ends_at,
      max_attendees: entity.max_attendees,
      status: entity.status,
      going_count: entity.going_count,
      interested_count: entity.interested_count,
      reminder_sent_at: entity.reminder_sent_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
