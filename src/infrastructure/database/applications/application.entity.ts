import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { BaseEntity } from "../base";
import { ApplicationStatus } from "@/common";
import { JobEntity } from "../jobs/job.entity";
import { TalentProfileEntity } from "../talent-profile/talent-profile.entity";

@Entity("applications")
@Unique(["job_id", "talent_profile_id"])
@Index(["job_id", "talent_profile_id"])
@Index(["status"])
@Index(["talent_profile_id"])
export class ApplicationEntity extends BaseEntity {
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

  @ManyToOne(() => JobEntity)
  @JoinColumn({ name: "job_id" })
  job?: JobEntity;

  @ManyToOne(() => TalentProfileEntity)
  @JoinColumn({ name: "talent_profile_id" })
  talent_profile?: TalentProfileEntity;
}
