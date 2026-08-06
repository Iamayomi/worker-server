import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  Unique,
} from "typeorm";
import {
  Collections,
  ContentType,
  ModerationAction,
  ModerationStatus,
} from "@/common";

@Entity(Collections.CONTENT_REPORTS)
@Unique("uq_content_reports_active_report", [
  "reporter_id",
  "target_type",
  "target_id",
])
@Index(["reporter_id"])
@Index(["target_type", "target_id"])
@Index(["status"])
export class ContentReportEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  reporter_id: string;

  @Column({ type: "varchar", length: 30 })
  target_type: ContentType;

  @Column({ type: "uuid" })
  target_id: string;

  @Column({ type: "varchar", length: 50 })
  reason: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({
    type: "varchar",
    length: 30,
    default: ModerationStatus.PENDING,
  })
  status: ModerationStatus;

  @Column({
    type: "varchar",
    length: 30,
    default: ModerationAction.NONE,
  })
  action_taken: ModerationAction;

  @Column({ type: "uuid", nullable: true })
  admin_id: string | null;

  @Column({ type: "text", nullable: true })
  admin_note: string | null;

  @Column({ type: "timestamptz", nullable: true })
  resolved_at: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date | null;
}
