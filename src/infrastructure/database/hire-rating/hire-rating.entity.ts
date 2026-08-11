import { Entity, Column, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { Application } from "../applications/application.entity";
import { Job } from "../jobs/job.entity";
import { TalentProfile } from "../talent-profile/talent-profile.entity";
import { ClientProfile } from "../client-profile/client-profile.entity";

@Entity(Collections.HIRE_RATINGS)
@Unique(["application_id"])
@Index(["client_profile_id"])
@Index(["job_id"])
@Index(["talent_profile_id"])
export class HireRating extends BaseEntity {
  @Column({ type: "uuid" })
  application_id: string;

  @ManyToOne(() => Application, { onDelete: "CASCADE" })
  @JoinColumn({ name: "application_id" })
  application: Application;

  @Column({ type: "uuid" })
  job_id: string;

  @ManyToOne(() => Job, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job: Job;

  @Column({ type: "uuid" })
  talent_profile_id: string;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talentProfile: TalentProfile;

  @Column({ type: "uuid" })
  client_profile_id: string;

  @ManyToOne(() => ClientProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_profile_id" })
  clientProfile: ClientProfile;

  @Column({ type: "smallint" })
  rating: number;

  @Column({ type: "text", nullable: true })
  review: string | null;
}
