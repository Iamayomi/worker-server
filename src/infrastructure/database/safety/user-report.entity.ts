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
  ReportAction,
  ReportReason,
  ReportStatus,
} from "@/common";

@Entity(Collections.USER_REPORTS)
@Unique("uq_user_reports_active_report", ["reporter_id", "reported_id"])
@Index(["reporter_id"])
@Index(["reported_id"])
@Index(["status"])
export class UserReportEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  reporter_id: string;

  @Column({ type: "uuid" })
  reported_id: string;

  @Column({ type: "varchar", length: 50 })
  reason: ReportReason;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({
    type: "varchar",
    length: 30,
    default: ReportStatus.PENDING,
  })
  status: ReportStatus;

  @Column({
    type: "varchar",
    length: 30,
    default: ReportAction.NONE,
  })
  action_taken: ReportAction;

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
