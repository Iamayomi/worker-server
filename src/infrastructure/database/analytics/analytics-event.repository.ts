import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThan } from "typeorm";
import { AnalyticsEvent } from "./analytics-event.entity";
import { AnalyticsEvent as DomainAnalyticsEvent } from "@/domain/analytics/entities/analytics-event.entity";
import { TypeOrmBaseRepository } from "../base";
import { AnalyticsEventType, AnalyticsTargetType } from "@/common";

export interface DailyCountRow {
  date: string;
  count: string;
}

@Injectable()
export class AnalyticsEventRepository extends TypeOrmBaseRepository<AnalyticsEvent> {
  constructor(
    @InjectRepository(AnalyticsEvent)
    private readonly eventRepo: Repository<AnalyticsEvent>,
  ) {
    super(eventRepo);
  }

  async createFromDomain(
    event: DomainAnalyticsEvent,
  ): Promise<DomainAnalyticsEvent> {
    const props = event.snapshot();
    const created = await this.create({
      event_type: props.event_type,
      target_type: props.target_type,
      target_id: props.target_id,
      actor_type: props.actor_type ?? null,
      actor_id: props.actor_id ?? null,
      ip_address: props.ip_address ?? null,
      user_agent: props.user_agent ?? null,
    });
    return this.toDomain(created);
  }

  /**
   * Total events for a single target (e.g. profile views for one talent profile).
   */
  async countByTarget(
    targetType: AnalyticsTargetType,
    targetId: string,
    eventType: AnalyticsEventType,
    days?: number,
  ): Promise<number> {
    const qb = this.eventRepo
      .createQueryBuilder("e")
      .where("e.target_type = :targetType", { targetType })
      .andWhere("e.target_id = :targetId", { targetId })
      .andWhere("e.event_type = :eventType", { eventType });

    if (days) {
      const since = this.daysAgo(days);
      qb.andWhere("e.created_at >= :since", { since });
    }

    return qb.getCount();
  }

  /**
   * Daily event counts for a single target, zero-filled by the caller.
   */
  async countByDay(
    targetType: AnalyticsTargetType,
    targetId: string,
    eventType: AnalyticsEventType,
    days: number,
  ): Promise<DailyCountRow[]> {
    const since = this.daysAgo(days);
    return this.eventRepo
      .createQueryBuilder("e")
      .select("TO_CHAR(e.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("e.target_type = :targetType", { targetType })
      .andWhere("e.target_id = :targetId", { targetId })
      .andWhere("e.event_type = :eventType", { eventType })
      .andWhere("e.created_at >= :since", { since })
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<DailyCountRow>();
  }

  /**
   * Total events performed by one actor (e.g. talent profiles viewed by an
   * employer). Powers Phase 3 talent-search analytics.
   */
  async countByActor(
    eventType: AnalyticsEventType,
    targetType: AnalyticsTargetType,
    actorId: string,
    days?: number,
  ): Promise<number> {
    const qb = this.eventRepo
      .createQueryBuilder("e")
      .where("e.event_type = :eventType", { eventType })
      .andWhere("e.target_type = :targetType", { targetType })
      .andWhere("e.actor_id = :actorId", { actorId });

    if (days) {
      const since = this.daysAgo(days);
      qb.andWhere("e.created_at >= :since", { since });
    }

    return qb.getCount();
  }

  /**
   * Daily event counts for one actor, zero-filled by the caller.
   */
  async countByDayForActor(
    eventType: AnalyticsEventType,
    targetType: AnalyticsTargetType,
    actorId: string,
    days: number,
  ): Promise<DailyCountRow[]> {
    const since = this.daysAgo(days);
    return this.eventRepo
      .createQueryBuilder("e")
      .select("TO_CHAR(e.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("e.event_type = :eventType", { eventType })
      .andWhere("e.target_type = :targetType", { targetType })
      .andWhere("e.actor_id = :actorId", { actorId })
      .andWhere("e.created_at >= :since", { since })
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<DailyCountRow>();
  }

  /**
   * Total events across many targets (e.g. job views across a client's jobs).
   */
  async countByTargetList(
    targetType: AnalyticsTargetType,
    eventType: AnalyticsEventType,
    targetIds: string[],
    days?: number,
  ): Promise<number> {
    if (targetIds.length === 0) return 0;

    const qb = this.eventRepo
      .createQueryBuilder("e")
      .where("e.target_type = :targetType", { targetType })
      .andWhere("e.event_type = :eventType", { eventType })
      .andWhere("e.target_id IN (:...targetIds)", { targetIds });

    if (days) {
      const since = this.daysAgo(days);
      qb.andWhere("e.created_at >= :since", { since });
    }

    return qb.getCount();
  }

  /**
   * Daily event counts across many targets, zero-filled by the caller.
   */
  async countByDayForTargetList(
    targetType: AnalyticsTargetType,
    eventType: AnalyticsEventType,
    targetIds: string[],
    days: number,
  ): Promise<DailyCountRow[]> {
    if (targetIds.length === 0) return [];

    const since = this.daysAgo(days);
    return this.eventRepo
      .createQueryBuilder("e")
      .select("TO_CHAR(e.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("e.target_type = :targetType", { targetType })
      .andWhere("e.event_type = :eventType", { eventType })
      .andWhere("e.target_id IN (:...targetIds)", { targetIds })
      .andWhere("e.created_at >= :since", { since })
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<DailyCountRow>();
  }

  /**
   * Whether the same actor recorded the same event on the same target within
   * the last `cooldownMinutes` (default 60). Used to de-duplicate view events.
   */
  async existsRecentByActorAndTarget(
    targetType: AnalyticsTargetType,
    targetId: string,
    eventType: AnalyticsEventType,
    actorId?: string,
    actorType?: string,
    cooldownMinutes = 60,
  ): Promise<boolean> {
    if (!actorId) return false;

    const since = new Date(Date.now() - cooldownMinutes * 60 * 1000);
    return this.eventRepo.exists({
      where: {
        target_type: targetType,
        target_id: targetId,
        event_type: eventType,
        actor_id: actorId,
        actor_type: actorType,
        created_at: MoreThan(since),
      },
    });
  }

  /**
   * Average events per distinct target (platform benchmark).
   */
  async averagePerTarget(
    targetType: AnalyticsTargetType,
    eventType: AnalyticsEventType,
    days?: number,
  ): Promise<number> {
    const qb = this.eventRepo
      .createQueryBuilder("e")
      .select(
        "COALESCE(COUNT(*)::numeric / NULLIF(COUNT(DISTINCT e.target_id), 0), 0)",
        "avg",
      )
      .where("e.target_type = :targetType", { targetType })
      .andWhere("e.event_type = :eventType", { eventType });

    if (days) {
      const since = this.daysAgo(days);
      qb.andWhere("e.created_at >= :since", { since });
    }

    const row = await qb.getRawOne<{ avg: string }>();
    return Number(row?.avg ?? 0);
  }

  toDomain(entity: AnalyticsEvent): DomainAnalyticsEvent {
    return DomainAnalyticsEvent.fromPersistence({
      id: entity.id,
      event_type: entity.event_type,
      target_type: entity.target_type,
      target_id: entity.target_id,
      actor_type:
        entity.actor_type as DomainAnalyticsEvent["props"]["actor_type"],
      actor_id: entity.actor_id,
      ip_address: entity.ip_address,
      user_agent: entity.user_agent,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  private daysAgo(days: number): Date {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));
    return since;
  }
}
