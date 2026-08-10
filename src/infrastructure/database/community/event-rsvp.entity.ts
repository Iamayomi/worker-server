import { Entity, Column, Unique, Index } from "typeorm";
import { Collections, EventRsvpStatus } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.EVENT_RSVPS)
@Unique(["event_id", "user_id"])
@Index(["event_id"])
@Index(["user_id"])
@Index(["event_id", "response"])
export class EventRsvpEntity extends BaseEntity {
  @Column({ type: "uuid" })
  event_id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 20 })
  response: EventRsvpStatus;
}
