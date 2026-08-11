import { Entity, Column, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import {
  Collections,
  ReportAction,
  ReportReason,
  ReportStatus,
} from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.USER_REPORTS)
@Unique("uq_user_reports_active_report", ["reporter_id", "reported_id"])
@Index(["reporter_id"])
@Index(["reported_id"])
@Index(["status"])
export class UserReport extends BaseEntity {
  @Column({ type: "uuid" })
  reporter_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "reporter_id" })
  reporter: User;

  @Column({ type: "uuid" })
  reported_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "reported_id" })
  reported: User;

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

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "admin_id" })
  admin: User;

  @Column({ type: "text", nullable: true })
  admin_note: string | null;

  @Column({ type: "timestamptz", nullable: true })
  resolved_at: Date | null;
}
