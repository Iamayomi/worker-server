import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import { AnalyticsEventType, AnalyticsTargetType, Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.ANALYTICS_EVENTS)
@Index(["event_type", "target_type", "target_id"])
@Index(["target_type", "target_id", "created_at"])
@Index(["event_type", "created_at"])
export class AnalyticsEvent extends BaseEntity {
  @Column({ type: "varchar", length: 30 })
  event_type: AnalyticsEventType;

  @Column({ type: "varchar", length: 30 })
  target_type: AnalyticsTargetType;

  @Column({ type: "uuid" })
  target_id: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  actor_type: string | null;

  @Column({ type: "uuid", nullable: true })
  actor_id: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "actor_id" })
  actor: User;

  @Column({ type: "varchar", length: 64, nullable: true })
  ip_address: string | null;

  @Column({ type: "text", nullable: true })
  user_agent: string | null;
}
