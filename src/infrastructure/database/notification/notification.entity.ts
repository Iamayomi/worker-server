import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

export enum NotificationType {
  EMAIL = "email",
  IN_APP = "in_app",
  PUSH = "push",
}

export enum NotificationStatus {
  PENDING = "pending",
  SENT = "sent",
  DELIVERED = "delivered",
  FAILED = "failed",
  READ = "read",
}

export enum NotificationCategory {
  AUTH = "auth",
  SYSTEM = "system",
  JOB = "job",
  APPLICATION = "application",
  OFFER = "offer",
  CHAT = "chat",
  FOLLOW = "follow",
  INTERVIEW = "interview",
  BILLING = "billing",
  OUTREACH = "outreach",
  TALENT = "talent",
}

@Entity(Collections.NOTIFICATIONS)
@Index(["user_id", "status"])
@Index(["user_id", "created_at"])
@Index(["type", "status"])
export class Notification extends BaseEntity {
  @Column({ type: "uuid" })
  @Index()
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "enum", enum: NotificationType })
  type: NotificationType;

  @Column({ type: "enum", enum: NotificationCategory })
  category: NotificationCategory;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "text" })
  message: string;

  @Column({
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  status: NotificationStatus;

  @Column({ type: "varchar", length: 255, nullable: true })
  email_id: string | null; // Resend email ID

  @Column({ type: "varchar", length: 255, nullable: true })
  template_name: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, any> | null;

  @Column({ type: "timestamptz", nullable: true })
  sent_at: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  read_at: Date | null;
}
