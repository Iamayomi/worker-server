import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { BaseEntity } from "../base";
import { Collections, InterviewParty, InterviewRsvpStatus } from "@/common";
import { InterviewEntity } from "./interview.entity";

@Entity(Collections.INTERVIEW_PARTICIPANTS)
@Unique(["interview_id", "party", "profile_id"])
@Index(["interview_id"])
@Index(["profile_id"])
export class InterviewParticipantEntity extends BaseEntity {
  @Column({ name: "interview_id", type: "uuid" })
  interview_id!: string;

  @Column({ type: "varchar", length: 20 })
  party!: InterviewParty;

  @Column({ name: "profile_id", type: "uuid" })
  profile_id!: string;

  @Column({
    name: "rsvp_status",
    type: "varchar",
    length: 20,
    default: InterviewRsvpStatus.INVITED,
  })
  rsvp_status!: InterviewRsvpStatus;

  @Column({ type: "text", nullable: true })
  note?: string;

  @Column({ name: "responded_at", type: "timestamptz", nullable: true })
  responded_at?: Date;

  @ManyToOne(() => InterviewEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "interview_id" })
  interview?: InterviewEntity;
}
