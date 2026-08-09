import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { Collections, InterviewEventType, InterviewStatus } from "@/common";
import { InterviewEntity } from "./interview.entity";

@Entity(Collections.INTERVIEW_EVENTS)
@Index(["interview_id", "created_at"])
export class InterviewEventEntity extends BaseEntity {
  @Column({ name: "interview_id", type: "uuid" })
  interview_id!: string;

  @Column({ name: "event_type", type: "varchar", length: 30 })
  event_type!: InterviewEventType;

  @Column({
    name: "from_status",
    type: "varchar",
    length: 20,
    nullable: true,
  })
  from_status?: InterviewStatus;

  @Column({
    name: "to_status",
    type: "varchar",
    length: 20,
    nullable: true,
  })
  to_status?: InterviewStatus;

  @Column({ name: "actor_id", type: "uuid", nullable: true })
  actor_id?: string;

  @Column({ name: "actor_role", type: "varchar", length: 30, nullable: true })
  actor_role?: string;

  @Column({ type: "text", nullable: true })
  note?: string;

  @ManyToOne(() => InterviewEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "interview_id" })
  interview?: InterviewEntity;
}
