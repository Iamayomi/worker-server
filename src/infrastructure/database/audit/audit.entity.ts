import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.AUDIT_LOGS)
@Index(["user_id"])
@Index(["action"])
@Index(["entity_type", "entity_id"])
export class AuditEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 50 })
  action: string;

  @Column({ type: "varchar", length: 50 })
  entity_type: string;

  @Column({ type: "uuid", nullable: true })
  entity_id: string;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, unknown>;

  @Column({ type: "varchar", length: 45, nullable: true })
  ip_address: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  device_info: string;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;
}
