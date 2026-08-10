import { Entity, Column, Index } from "typeorm";
import {
  Collections,
  CommunityEventStatus,
  CommunityEventType,
} from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.COMMUNITY_EVENTS)
@Index(["community_id"])
@Index(["organizer_id"])
@Index(["status"])
@Index(["starts_at"])
@Index(["community_id", "starts_at"])
@Index(["reminder_sent_at"])
export class CommunityEventEntity extends BaseEntity {
  @Column({ type: "uuid" })
  community_id: string;

  @Column({ type: "uuid" })
  organizer_id: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ type: "varchar", length: 20 })
  event_type: CommunityEventType;

  @Column({ type: "text", nullable: true })
  location?: string;

  @Column({ type: "varchar", length: 2048, nullable: true })
  meet_link?: string;

  @Column({ type: "timestamptz" })
  starts_at: Date;

  @Column({ type: "timestamptz", nullable: true })
  ends_at?: Date;

  @Column({ type: "int", nullable: true })
  max_attendees?: number;

  @Column({
    type: "varchar",
    length: 20,
    default: CommunityEventStatus.PUBLISHED,
  })
  status: CommunityEventStatus;

  @Column({ type: "int", default: 0 })
  going_count: number;

  @Column({ type: "int", default: 0 })
  interested_count: number;

  @Column({ type: "timestamptz", nullable: true })
  reminder_sent_at?: Date;
}
