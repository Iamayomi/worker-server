import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Subscription as SubscriptionEntity } from "./subscription.entity";
import { Subscription as DomainSubscription } from "@/domain/subscription/entities/subscription.entity";
import type { SubscriptionProps } from "@/domain/subscription/entities/subscription.entity";
import { TypeOrmBaseRepository } from "../base";
import { PlanType, SubscriptionStatus, BillingInterval } from "@/common";
import type { AdminSubscriptionListItemData } from "@/domain/subscription/interface/admin-subscription.interface";

@Injectable()
export class SubscriptionRepository extends TypeOrmBaseRepository<SubscriptionEntity> {
  constructor(
    @InjectRepository(SubscriptionEntity)
    private readonly subRepository: Repository<SubscriptionEntity>,
  ) {
    super(subRepository);
  }

  async findDomainById(id: string): Promise<DomainSubscription | null> {
    const entity = await this.subRepository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async createDomain(props: SubscriptionProps): Promise<DomainSubscription> {
    const entity = this.subRepository.create({
      user_id: props.user_id,
      plan: props.plan,
      status: props.status,
      interval: props.interval,
      amount: props.amount,
      currency: props.currency,
      flw_subscription_id: props.flw_subscription_id ?? null,
      flw_plan_id: props.flw_plan_id ?? null,
      tx_ref: props.tx_ref ?? null,
      current_period_start: props.current_period_start ?? null,
      current_period_end: props.current_period_end ?? null,
      cancel_at_period_end: props.cancel_at_period_end,
      trial_ends_at: props.trial_ends_at ?? null,
      cancelled_at: props.cancelled_at ?? null,
    });
    const saved = await this.subRepository.save(entity);
    return this.toDomain(saved);
  }

  async findAdminSummary(): Promise<{
    total: number;
    active: number;
    trialing: number;
    canceled: number;
    mrr: number;
    planDistribution: Array<{ plan: PlanType; count: number }>;
  }> {
    const row = await this.subRepository
      .createQueryBuilder("s")
      .select("COUNT(s.id)", "total")
      .addSelect(
        "SUM(CASE WHEN s.status = :active THEN 1 ELSE 0 END)",
        "active",
      )
      .addSelect(
        "SUM(CASE WHEN s.status = :trialing THEN 1 ELSE 0 END)",
        "trialing",
      )
      .addSelect(
        "SUM(CASE WHEN s.status = :canceled THEN 1 ELSE 0 END)",
        "canceled",
      )
      .addSelect(
        "COALESCE(SUM(CASE WHEN s.status = :active AND s.amount IS NOT NULL THEN ROUND(s.amount / (CASE WHEN s.interval = :yearlyInterval THEN 12 ELSE 1 END), 2) ELSE 0 END), 0)",
        "mrr",
      )
      .setParameters({
        active: SubscriptionStatus.ACTIVE,
        trialing: SubscriptionStatus.TRIALING,
        canceled: SubscriptionStatus.CANCELED,
        yearlyInterval: BillingInterval.YEARLY,
      })
      .getRawOne();

    const distribution = await this.subRepository
      .createQueryBuilder("s")
      .select("s.plan", "plan")
      .addSelect("COUNT(s.id)", "count")
      .where("s.status IN (:...statuses)", {
        statuses: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
      })
      .groupBy("s.plan")
      .orderBy("COUNT(s.id)", "DESC")
      .getRawMany();

    return {
      total: Number(row?.total ?? 0),
      active: Number(row?.active ?? 0),
      trialing: Number(row?.trialing ?? 0),
      canceled: Number(row?.canceled ?? 0),
      mrr: Number(row?.mrr ?? 0),
      planDistribution: distribution.map(d => ({
        plan: d.plan as PlanType,
        count: Number(d.count),
      })),
    };
  }

  async findAdminPaginated(input: {
    page: number;
    limit: number;
    status?: string;
    plan?: string;
  }): Promise<{ items: AdminSubscriptionListItemData[]; total: number }> {
    const qb = this.subRepository
      .createQueryBuilder("s")
      .leftJoin("users", "u", "u.id = s.user_id")
      .select("s.id", "id")
      .addSelect("s.user_id", "userId")
      .addSelect("u.email", "userEmail")
      .addSelect("u.account_type", "accountType")
      .addSelect("s.plan", "plan")
      .addSelect("s.status", "status")
      .addSelect("s.interval", "interval")
      .addSelect("s.amount", "amount")
      .addSelect("s.currency", "currency")
      .addSelect("s.cancel_at_period_end", "cancelAtPeriodEnd")
      .addSelect("s.current_period_end", "currentPeriodEnd")
      .addSelect("s.trial_ends_at", "trialEndsAt")
      .addSelect("s.cancelled_at", "cancelledAt")
      .addSelect("s.created_at", "createdAt")
      .orderBy("s.created_at", "DESC");

    if (input.status) {
      qb.andWhere("s.status = :status", { status: input.status });
    }
    if (input.plan) {
      qb.andWhere("s.plan = :plan", { plan: input.plan });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .offset((input.page - 1) * input.limit)
      .limit(input.limit)
      .getRawMany<{
        id: string;
        userId: string;
        userEmail: string | null;
        accountType: string | null;
        plan: string;
        status: string;
        interval: string;
        amount: string | null;
        currency: string;
        cancelAtPeriodEnd: boolean;
        currentPeriodEnd: string | null;
        trialEndsAt: string | null;
        cancelledAt: string | null;
        createdAt: string;
      }>();

    return {
      total,
      items: rows.map(row => ({
        id: row.id,
        userId: row.userId,
        userEmail: row.userEmail ?? null,
        accountType: row.accountType ?? null,
        plan: row.plan,
        status: row.status,
        interval: row.interval,
        amount: row.amount != null ? Number(row.amount) : null,
        currency: row.currency,
        cancelAtPeriodEnd: !!row.cancelAtPeriodEnd,
        currentPeriodEnd: row.currentPeriodEnd
          ? new Date(row.currentPeriodEnd)
          : null,
        trialEndsAt: row.trialEndsAt ? new Date(row.trialEndsAt) : null,
        cancelledAt: row.cancelledAt ? new Date(row.cancelledAt) : null,
        createdAt: new Date(row.createdAt),
      })),
    };
  }

  async findRenewalsDue(
    from: Date,
    to: Date,
  ): Promise<
    Array<{ userId: string; email: string; plan: PlanType; dueDate: Date }>
  > {
    return this.subRepository
      .createQueryBuilder("s")
      .innerJoin("users", "u", "u.id = s.user_id AND u.deleted_at IS NULL")
      .select("s.user_id", "userId")
      .addSelect("u.email", "email")
      .addSelect("s.plan", "plan")
      .addSelect("s.current_period_end", "dueDate")
      .where("s.status = :status", { status: SubscriptionStatus.ACTIVE })
      .andWhere("s.cancel_at_period_end = FALSE")
      .andWhere("s.current_period_end >= :from", { from })
      .andWhere("s.current_period_end <= :to", { to })
      .getRawMany()
      .then(rows =>
        rows.map(row => ({ ...row, dueDate: new Date(row.dueDate) })),
      );
  }

  async findByUserId(userId: string): Promise<DomainSubscription | null> {
    const entity = await this.subRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveByUserId(userId: string): Promise<DomainSubscription | null> {
    const entity = await this.subRepository
      .createQueryBuilder("s")
      .where("s.user_id = :userId", { userId })
      .andWhere("s.status IN (:...statuses)", {
        statuses: ["active", "trialing"],
      })
      .orderBy("s.created_at", "DESC")
      .getOne();
    return entity ? this.toDomain(entity) : null;
  }

  async findByTxRef(txRef: string): Promise<DomainSubscription | null> {
    const entity = await this.subRepository.findOne({
      where: { tx_ref: txRef },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findTrialingExpired(now: Date): Promise<DomainSubscription[]> {
    const entities = await this.subRepository
      .createQueryBuilder("s")
      .where("s.status = :status", { status: "trialing" })
      .andWhere("s.trial_ends_at IS NOT NULL AND s.trial_ends_at < :now", {
        now,
      })
      .getMany();
    return entities.map(e => this.toDomain(e));
  }

  async downgradeExpiredTrials(now: Date): Promise<void> {
    await this.subRepository
      .createQueryBuilder()
      .update()
      .set({ plan: PlanType.FREE, status: SubscriptionStatus.CANCELED })
      .where("status = :status", { status: "trialing" })
      .andWhere("trial_ends_at IS NOT NULL AND trial_ends_at < :now", { now })
      .execute();
  }

  async updateFromPersistence(
    id: string,
    domain: DomainSubscription,
  ): Promise<DomainSubscription> {
    await this.subRepository.update(id, this.toPersistence(domain));
    const entity = await this.subRepository.findOne({ where: { id } });
    if (!entity) throw new Error("Subscription not found after update");
    return this.toDomain(entity);
  }

  toDomain(entity: SubscriptionEntity): DomainSubscription {
    return DomainSubscription.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      plan: entity.plan,
      status: entity.status,
      interval: entity.interval,
      amount: entity.amount,
      currency: entity.currency,
      flw_subscription_id: entity.flw_subscription_id,
      flw_plan_id: entity.flw_plan_id,
      tx_ref: entity.tx_ref,
      current_period_start: entity.current_period_start,
      current_period_end: entity.current_period_end,
      cancel_at_period_end: entity.cancel_at_period_end,
      trial_ends_at: entity.trial_ends_at,
      cancelled_at: entity.cancelled_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  toPersistence(domain: DomainSubscription): Partial<SubscriptionEntity> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      plan: props.plan,
      status: props.status,
      interval: props.interval,
      amount: props.amount,
      currency: props.currency,
      flw_subscription_id: props.flw_subscription_id ?? null,
      flw_plan_id: props.flw_plan_id ?? null,
      tx_ref: props.tx_ref ?? null,
      current_period_start: props.current_period_start ?? null,
      current_period_end: props.current_period_end ?? null,
      cancel_at_period_end: props.cancel_at_period_end,
      trial_ends_at: props.trial_ends_at ?? null,
      cancelled_at: props.cancelled_at ?? null,
    };
  }
}
