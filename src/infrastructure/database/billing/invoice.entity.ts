import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { Collections, InvoiceStatus } from "@/common";
import { User } from "../user/user.entity";
import { Subscription } from "./subscription.entity";

@Entity(Collections.INVOICES)
@Index(["user_id"])
@Index(["subscription_id"])
@Index(["status"])
export class Invoice extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "subscription_id", type: "uuid", nullable: true })
  subscription_id!: string | null;

  @ManyToOne(() => Subscription, { onDelete: "SET NULL" })
  @JoinColumn({ name: "subscription_id" })
  subscription!: Subscription | null;

  @Column({ name: "tx_ref", type: "varchar", length: 255, nullable: true })
  tx_ref!: string | null;

  @Column({
    name: "flw_transaction_id",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  flw_transaction_id!: string | null;

  @Column({ type: "varchar", length: 20 })
  plan!: string;

  @Column({ type: "numeric", nullable: true })
  amount!: number | null;

  @Column({ type: "varchar", length: 5, default: "NGN" })
  currency!: string;

  @Column({
    type: "varchar",
    length: 20,
    default: InvoiceStatus.PENDING,
  })
  status!: InvoiceStatus;

  @Column({ name: "paid_at", type: "timestamptz", nullable: true })
  paid_at!: Date | null;
}
