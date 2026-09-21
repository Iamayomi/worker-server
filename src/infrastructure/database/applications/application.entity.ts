import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { ApplicationStatus } from "@/common";
import { Job } from "../jobs/job.entity";
import { TalentProfile } from "../talent-profile/talent-profile.entity";

@Entity(Collections.APPLICATIONS)
@Unique(["job_id", "talent_profile_id"])
@Index(["job_id", "talent_profile_id"])
@Index(["status"])
@Index(["talent_profile_id"])
export class Application extends BaseEntity {
  @Column({ name: "job_id", type: "uuid" })
  job_id!: string;

  @Column({ name: "talent_profile_id", type: "uuid" })
  talent_profile_id!: string;

  @Column({
    type: "varchar",
    length: 30,
    default: ApplicationStatus.APPLIED,
  })
  status!: ApplicationStatus;

  @Column({ name: "applicant_name", type: "varchar", length: 200 })
  applicant_name!: string;

  @Column({ name: "applicant_email", type: "varchar", length: 255 })
  applicant_email!: string;

  @Column({
    name: "applicant_phone",
    type: "varchar",
    length: 20,
    nullable: true,
  })
  applicant_phone?: string;

  @Column({ name: "years_of_experience", type: "smallint", nullable: true })
  years_of_experience?: number;

  @Column({ name: "cover_letter", type: "text", nullable: true })
  cover_letter?: string;

  @Column({ name: "proposed_rate", type: "numeric", nullable: true })
  proposed_rate?: string;

  @Column({ type: "varchar", length: 3, nullable: true })
  currency?: string;

  @Column({ name: "client_note", type: "text", nullable: true })
  client_note?: string;

  @Column({ name: "rejection_reason", type: "text", nullable: true })
  rejection_reason?: string;

  @ManyToOne(() => Job, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job?: Job;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talent_profile?: TalentProfile;
}
