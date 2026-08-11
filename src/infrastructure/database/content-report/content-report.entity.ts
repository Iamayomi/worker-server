import { Entity, Column, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import {
  Collections,
  ContentType,
  ModerationAction,
  ModerationStatus,
} from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.CONTENT_REPORTS)
@Unique("uq_content_reports_active_report", [
  "reporter_id",
  "target_type",
  "target_id",
])
@Index(["reporter_id"])
@Index(["target_type", "target_id"])
@Index(["status"])
export class ContentReport extends BaseEntity {
  @Column({ type: "uuid" })
  reporter_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "reporter_id" })
  reporter: User;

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

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "admin_id" })
  admin: User;

  @Column({ type: "text", nullable: true })
  admin_note: string | null;

  @Column({ type: "timestamptz", nullable: true })
  resolved_at: Date | null;
}
