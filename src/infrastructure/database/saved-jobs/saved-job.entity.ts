import { Entity, Column, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";
import { Job } from "../jobs/job.entity";
import { TalentProfile } from "../talent-profile/talent-profile.entity";

@Entity(Collections.SAVED_JOBS)
@Unique(["talent_profile_id", "job_id"])
@Index(["talent_profile_id"])
@Index(["job_id"])
export class SavedJob extends BaseEntity {
  @Column({ name: "talent_profile_id", type: "uuid" })
  talent_profile_id: string;

  @Column({ name: "job_id", type: "uuid" })
  job_id: string;

  @ManyToOne(() => Job, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job: Job;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talent_profile: TalentProfile;
}
