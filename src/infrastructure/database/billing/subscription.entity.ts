import { Entity, Column, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections, PlanType, SubscriptionStatus } from "@/common";
import { User } from "../user/user.entity";

@Entity(Collections.SUBSCRIPTIONS)
@Unique(["user_id"])
@Index(["status"])
@Index(["trial_ends_at"])
export class Subscription extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "plan", type: "varchar", default: PlanType.FREE })
  plan: PlanType;

  @Column({
    name: "status",
    type: "varchar",
    default: SubscriptionStatus.TRIALING,
  })
  status: SubscriptionStatus;

  @Column({ name: "subscriber_id", type: "bigint", nullable: true })
  subscriber_id: string | null;

  @Column({ name: "plan_token", type: "varchar", nullable: true })
  plan_token: string | null;

  @Column({ name: "amount", type: "integer", nullable: true })
  amount: number | null;

  @Column({ name: "currency", type: "varchar", default: "NGN" })
  currency: string;

  @Column({ name: "next_due_date", type: "timestamptz", nullable: true })
  next_due_date: Date | null;

  @Column({ name: "trial_ends_at", type: "timestamptz", nullable: true })
  trial_ends_at: Date | null;

  @Column({ name: "cancel_at_period_end", type: "boolean", default: false })
  cancel_at_period_end: boolean;

  @Column({ name: "cancelled_at", type: "timestamptz", nullable: true })
  cancelled_at: Date | null;
}
