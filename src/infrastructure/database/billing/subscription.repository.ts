import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Subscription as SubscriptionEntity } from "./subscription.entity";
import { Subscription as DomainSubscription } from "@/domain/billing/entities/subscription.entity";
import { TypeOrmBaseRepository } from "../base";
import { PlanType, SubscriptionStatus } from "@/common";

@Injectable()
export class SubscriptionRepository extends TypeOrmBaseRepository<SubscriptionEntity> {
  constructor(
    @InjectRepository(SubscriptionEntity)
    private readonly subRepository: Repository<SubscriptionEntity>,
  ) {
    super(subRepository);
  }

  async findRenewalsDue(from: Date, to: Date): Promise<Array<{ userId: string; email: string; plan: PlanType; dueDate: Date }>> {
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
      .then(rows => rows.map(row => ({ ...row, dueDate: new Date(row.dueDate) })));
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
