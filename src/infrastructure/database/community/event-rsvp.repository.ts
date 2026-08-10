import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EventRsvpEntity } from "./event-rsvp.entity";
import { EventRsvp as DomainRsvp } from "@/domain/community/entities/event-rsvp.entity";
import {
  EventRsvpData,
  AuthorSummary,
} from "@/domain/community/interface/community.interface";
import { TypeOrmBaseRepository } from "../base";
import { EventRsvpStatus } from "@/common";

@Injectable()
export class EventRsvpRepository extends TypeOrmBaseRepository<EventRsvpEntity> {
  constructor(
    @InjectRepository(EventRsvpEntity)
    private readonly repo: Repository<EventRsvpEntity>,
  ) {
    super(repo);
  }

  async findByEventAndUser(
    eventId: string,
    userId: string,
  ): Promise<DomainRsvp | null> {
    const entity = await this.repo.findOne({
      where: { event_id: eventId, user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(domain: DomainRsvp): Promise<DomainRsvp> {
    const props = domain.snapshot();
    const entity = await this.create({
      event_id: props.event_id,
      user_id: props.user_id,
      response: props.response,
    });
    return this.toDomain(entity);
  }

  async saveDomain(domain: DomainRsvp): Promise<DomainRsvp> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("RSVP not found");
    Object.assign(entity, { response: props.response });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async countByEventAndResponse(
    eventId: string,
    response: EventRsvpStatus,
  ): Promise<number> {
    return this.repo.countBy({ event_id: eventId, response });
  }

  async listUserIdsForEvent(eventId: string): Promise<string[]> {
    const rows = await this.repo
      .createQueryBuilder("r")
      .select("r.user_id", "userId")
      .where("r.event_id = :eventId", { eventId })
      .andWhere("r.response IN (:...responses)", {
        responses: [EventRsvpStatus.GOING, EventRsvpStatus.INTERESTED],
      })
      .getRawMany();
    return rows.map(row => row.userId);
  }

  async listByEvent(
    eventId: string,
    page: number,
    limit: number,
    response?: EventRsvpStatus,
  ): Promise<{ rsvps: EventRsvpData[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("r")
      .leftJoin("users", "u", "u.id = r.user_id")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .select("r.id", "id")
      .addSelect("r.event_id", "event_id")
      .addSelect("r.user_id", "user_id")
      .addSelect("r.response", "response")
      .addSelect("r.created_at", "created_at")
      .addSelect("u.email", "author_email")
      .addSelect("u.avatar_url", "author_avatar")
      .addSelect("cp.company_name", "author_company")
      .addSelect("tp.first_name", "author_first_name")
      .addSelect("tp.last_name", "author_last_name")
      .addSelect("tp.avatar_url", "author_talent_avatar")
      .addSelect("cp.logo_url", "author_logo")
      .where("r.event_id = :eventId", { eventId });

    if (response) {
      qb.andWhere("r.response = :response", { response });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("r.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { rsvps: rows.map(row => this.toRsvpData(row)), total };
  }

  toRsvpData(row: Record<string, any>): EventRsvpData {
    const name =
      row.author_company ||
      `${row.author_first_name ?? ""} ${row.author_last_name ?? ""}`.trim();
    const user: AuthorSummary = {
      userId: row.user_id,
      name: name || row.author_email || "Unknown",
      email: row.author_email,
      avatarUrl: row.author_company
        ? (row.author_logo ?? row.author_avatar)
        : (row.author_talent_avatar ?? row.author_avatar),
    };
    return {
      id: row.id,
      eventId: row.event_id,
      userId: row.user_id,
      response: row.response,
      user,
      createdAt: new Date(row.created_at),
    };
  }

  toDomain(entity: EventRsvpEntity): DomainRsvp {
    return DomainRsvp.fromPersistence({
      id: entity.id,
      event_id: entity.event_id,
      user_id: entity.user_id,
      response: entity.response,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
