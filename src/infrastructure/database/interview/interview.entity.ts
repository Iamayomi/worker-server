import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "../base";
import { Collections, InterviewStatus, InterviewType } from "@/common";

@Entity(Collections.INTERVIEWS)
@Index(["application_id"])
@Index(["job_id"])
@Index(["company_id"])
@Index(["candidate_id"])
@Index(["status"])
@Index(["scheduled_at"])
export class InterviewEntity extends BaseEntity {
  @Column({ name: "application_id", type: "uuid" })
  application_id!: string;

  @Column({ name: "job_id", type: "uuid" })
  job_id!: string;

  @Column({ name: "company_id", type: "uuid" })
  company_id!: string;

  @Column({ name: "candidate_id", type: "uuid" })
  candidate_id!: string;

  @Column({ type: "varchar", length: 30 })
  type!: InterviewType;

  @Column({
    type: "varchar",
    length: 20,
    default: InterviewStatus.INVITED,
  })
  status!: InterviewStatus;

  @Column({ name: "scheduled_at", type: "timestamptz" })
  scheduled_at!: Date;

  @Column({ type: "varchar", length: 64, default: "UTC" })
  timezone!: string;

  @Column({ name: "duration_minutes", type: "smallint", default: 60 })
  duration_minutes!: number;

  @Column({
    name: "meeting_link",
    type: "varchar",
    length: 500,
    nullable: true,
  })
  meeting_link?: string;

  @Column({
    name: "video_provider",
    type: "varchar",
    length: 20,
    nullable: true,
  })
  video_provider?: string;

  @Index()
  @Column({
    name: "google_event_id",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  google_event_id?: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  location?: string;

  @Column({ type: "smallint", nullable: true })
  rating?: number;

  @Column({ type: "text", nullable: true })
  feedback?: string;

  @Column({ name: "reschedule_count", type: "smallint", default: 0 })
  reschedule_count!: number;

  @Column({
    name: "proposed_reschedule_at",
    type: "timestamptz",
    nullable: true,
  })
  proposed_reschedule_at?: Date;

  @Column({
    name: "reschedule_requested_at",
    type: "timestamptz",
    nullable: true,
  })
  reschedule_requested_at?: Date;

  @Column({
    name: "reminder_job_ids",
    type: "jsonb",
    default: () => "'[]'::jsonb",
  })
  reminder_job_ids!: string[];
}
