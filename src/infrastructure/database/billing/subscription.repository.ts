import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Subscription } from "./subscription.entity";
import { TypeOrmBaseRepository } from "../base";
import { Subscription as DomainSubscription } from "@/domain/billing/entities/subscription.entity";
import { PlanType, SubscriptionStatus } from "@/common";

@Injectable()
export class SubscriptionRepository extends TypeOrmBaseRepository<Subscription> {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
  ) {
    super(subscriptionRepo);
  }

  async findByUserId(userId: string): Promise<DomainSubscription | null> {
    const entity = await this.subscriptionRepo.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Single-statement update keyed on user_id. Unlike the base repository's
   * `findOneAndUpdate` (which is find -> update -> find = 3 round trips), this
   * issues one UPDATE and returns the affected row count. Callers that already
   * hold the hydrated subscription use this to skip the redundant reads.
   */
  async updateByUserId(
    userId: string,
    updates: Partial<Subscription>,
  ): Promise<number> {
    const result = await this.subscriptionRepo.update(
      { user_id: userId },
      updates,
    );
    return result.affected || 0;
  }

  async findBySubscriberId(
    subscriberId: string,
  ): Promise<DomainSubscription | null> {
    const entity = await this.subscriptionRepo.findOne({
      where: { subscriber_id: subscriberId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findTrialingExpired(now: Date): Promise<DomainSubscription[]> {
    const entities = await this.subscriptionRepo
      .createQueryBuilder("s")
      .where("s.status = :status", { status: "trialing" })
      .andWhere("s.trial_ends_at IS NOT NULL")
      .andWhere("s.trial_ends_at < :now", { now })
      .andWhere("s.deleted_at IS NULL")
      .getMany();
    return entities.map(e => this.toDomain(e));
  }

  /**
   * Downgrades trialing subscriptions whose trial window has elapsed to FREE.
   * Returns the number of subscriptions downgraded.
   */
  async downgradeExpiredTrials(now: Date): Promise<number> {
    const result = await this.subscriptionRepo
      .createQueryBuilder()
      .update(Subscription)
      .set({
        plan: PlanType.FREE,
        status: SubscriptionStatus.ACTIVE,
        trial_ends_at: null,
      })
      .where("status = :status", { status: "trialing" })
      .andWhere("trial_ends_at IS NOT NULL")
      .andWhere("trial_ends_at < :now", { now })
      .andWhere("deleted_at IS NULL")
      .execute();
    return result.affected || 0;
  }

  toPersistence(domain: DomainSubscription): Partial<Subscription> {
    const p = domain.snapshot();
    return {
      user_id: p.user_id,
      plan: p.plan,
      status: p.status,
      subscriber_id: p.subscriber_id ?? null,
      plan_token: p.plan_token ?? null,
      amount: p.amount ?? null,
      currency: p.currency ?? "NGN",
      next_due_date: p.next_due_date ?? null,
      trial_ends_at: p.trial_ends_at ?? null,
      cancel_at_period_end: p.cancel_at_period_end ?? false,
      cancelled_at: p.cancelled_at ?? null,
    };
  }

  toDomain(entity: Subscription): DomainSubscription {
    return DomainSubscription.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      plan: entity.plan,
      status: entity.status,
      subscriber_id: entity.subscriber_id,
      plan_token: entity.plan_token,
      amount: entity.amount,
      currency: entity.currency,
      next_due_date: entity.next_due_date,
      trial_ends_at: entity.trial_ends_at,
      cancel_at_period_end: entity.cancel_at_period_end,
      cancelled_at: entity.cancelled_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
