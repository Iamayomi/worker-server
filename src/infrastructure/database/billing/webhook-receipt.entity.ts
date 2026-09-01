import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";

@Entity(Collections.WEBHOOK_RECEIPTS)
@Index(["transaction_id"])
@Index(["tx_ref"])
export class WebhookReceipt extends BaseEntity {
  @Column({ name: "transaction_id", type: "bigint", nullable: true })
  transaction_id: string | null;

  @Column({ name: "tx_ref", type: "varchar", nullable: true })
  tx_ref: string | null;

  @Column({ name: "event_type", type: "varchar" })
  event_type: string;

  @Column({ name: "payload", type: "jsonb", default: {} })
  payload: Record<string, any>;

  @Column({ name: "status", type: "varchar", default: "processed" })
  status: string;
}
