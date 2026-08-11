import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import {
  Collections,
  FraudSeverity,
  FraudSignalStatus,
  FraudSignalType,
} from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.FRAUD_SIGNALS)
@Index(["user_id"])
@Index(["signal_type"])
@Index(["severity"])
@Index(["status"])
@Index(["created_at"])
export class FraudSignal extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 50 })
  signal_type: FraudSignalType;

  @Column({ type: "varchar", length: 20, default: FraudSeverity.LOW })
  severity: FraudSeverity;

  @Column({
    type: "varchar",
    length: 20,
    default: FraudSignalStatus.OPEN,
  })
  status: FraudSignalStatus;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  ip_address: string | null;

  @Column({ type: "text", nullable: true })
  device_info: string | null;

  @Column({ type: "uuid", nullable: true })
  reviewed_by: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "reviewed_by" })
  reviewer: User;

  @Column({ type: "timestamptz", nullable: true })
  reviewed_at: Date | null;
}
