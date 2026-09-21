import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import {
  Collections,
  PlanType,
  SubscriptionStatus,
  BillingInterval,
} from "@/common";
import { User } from "../user/user.entity";

@Entity(Collections.SUBSCRIPTIONS)
@Index(["user_id"])
@Index(["status"])
@Index(["plan"])
export class Subscription extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 20, default: PlanType.FREE })
  plan!: PlanType;

  @Column({
    type: "varchar",
    length: 20,
    default: SubscriptionStatus.ACTIVE,
  })
  status!: SubscriptionStatus;

  @Column({ type: "varchar", length: 10, default: BillingInterval.MONTHLY })
  interval!: BillingInterval;

  @Column({ type: "numeric", nullable: true })
  amount!: number | null;

  @Column({ type: "varchar", length: 5, default: "NGN" })
  currency!: string;

  @Column({ name: "flw_subscription_id", type: "varchar", nullable: true })
  flw_subscription_id!: string | null;

  @Column({ name: "flw_plan_id", type: "varchar", nullable: true })
  flw_plan_id!: string | null;

  @Column({ name: "tx_ref", type: "varchar", length: 255, nullable: true })
  tx_ref!: string | null;

  @Column({ name: "current_period_start", type: "timestamptz", nullable: true })
  current_period_start!: Date | null;

  @Column({ name: "current_period_end", type: "timestamptz", nullable: true })
  current_period_end!: Date | null;

  @Column({ name: "cancel_at_period_end", type: "boolean", default: false })
  cancel_at_period_end!: boolean;

  @Column({ name: "trial_ends_at", type: "timestamptz", nullable: true })
  trial_ends_at!: Date | null;

  @Column({ name: "cancelled_at", type: "timestamptz", nullable: true })
  cancelled_at!: Date | null;
}
