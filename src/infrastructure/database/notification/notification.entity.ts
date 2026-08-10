import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import { Collections } from "@/common";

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
  COMMUNITY = "community",
}

@Entity(Collections.NOTIFICATIONS)
@Index(["userId", "status"])
@Index(["userId", "createdAt"])
@Index(["type", "status"])
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  @Index()
  userId: string;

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
  emailId: string; // Resend email ID

  @Column({ type: "varchar", length: 255, nullable: true })
  templateName: string;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, any>;

  @Column({ type: "timestamptz", nullable: true })
  sentAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  readAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
