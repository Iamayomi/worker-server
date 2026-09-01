import { Entity, Column, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections, SubscriptionInvoiceStatus } from "@/common";
import { User } from "../user/user.entity";

@Entity(Collections.SUBSCRIPTION_INVOICES)
@Index(["user_id"])
@Index(["user_id", "created_at"])
export class SubscriptionInvoice extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "tx_ref", type: "varchar", nullable: true })
  tx_ref: string | null;

  @Column({ name: "transaction_id", type: "bigint", nullable: true })
  transaction_id: string | null;

  @Column({ name: "plan", type: "varchar", default: "free" })
  plan: string;

  @Column({ name: "amount", type: "integer", nullable: true })
  amount: number | null;

  @Column({ name: "currency", type: "varchar", default: "NGN" })
  currency: string;

  @Column({
    name: "status",
    type: "varchar",
    default: SubscriptionInvoiceStatus.SUCCESS,
  })
  status: SubscriptionInvoiceStatus;

  @Column({ name: "paid_at", type: "timestamptz", nullable: true })
  paid_at: Date | null;
}
