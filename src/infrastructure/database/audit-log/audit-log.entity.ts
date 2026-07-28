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
@Index(["entity_type", "entity_id"])
@Index(["action"])
export class AuditLogEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 100 })
  action: string;

  @Column({ type: "varchar", length: 50 })
  entity_type: string;

  @Column({ type: "uuid" })
  entity_id: string;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, any>;

  @Column({ type: "varchar", length: 45, nullable: true })
  ip_address: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  user_agent: string;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;
}
