import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import {
  AuditAction,
  AuditSeverity,
  AuditTargetType,
  Collections,
} from "@/common";

@Entity(Collections.AUDIT_LOGS)
@Index(["actor_id"])
@Index(["action"])
@Index(["target_type", "target_id"])
@Index(["severity"])
@Index(["created_at"])
export class AuditLogEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", nullable: true })
  actor_id: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  actor_email: string | null;

  @Column({ type: "varchar", length: 50 })
  action: AuditAction;

  @Column({ type: "varchar", length: 30 })
  target_type: AuditTargetType;

  @Column({ type: "uuid", nullable: true })
  target_id: string | null;

  @Column({ type: "varchar", length: 20, default: AuditSeverity.INFO })
  severity: AuditSeverity;

  @Column({ type: "varchar", length: 64, nullable: true })
  ip_address: string | null;

  @Column({ type: "text", nullable: true })
  user_agent: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;
}
