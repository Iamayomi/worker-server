import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from "typeorm";
import {
  Collections,
  EmploymentType,
  WorkPreference,
  JobStatus,
  ApplicationType,
} from "@/common";
import { BaseEntity } from "../base";
import { ClientProfile } from "../client-profile/client-profile.entity";

@Entity(Collections.JOBS)
@Unique(["client_profile_id", "title"])
@Index(["client_profile_id"])
@Index(["status"])
@Index(["category"])
@Index(["employment_type"])
@Index(["work_preference"])
@Index(["created_at"])
@Index(["is_boosted"])
export class Job extends BaseEntity {
  @Column({ type: "uuid", nullable: true })
  client_profile_id?: string;

  @ManyToOne(() => ClientProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_profile_id" })
  clientProfile?: ClientProfile;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  company_name?: string;

  @Column({ type: "text" })
  description: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  category?: string;

  @Column({ type: "varchar", length: 50 })
  employment_type: EmploymentType;

  @Column({ type: "varchar", length: 50 })
  work_preference: WorkPreference;

  @Column({ type: "varchar", length: 255 })
  location: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  country?: string;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  salary_min?: number;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  salary_max?: number;

  @Column({ type: "varchar", length: 3, nullable: true })
  currency?: string;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  cost?: number;

  @Column({ type: "simple-array" })
  skills_required: string[];

  @Column({ type: "varchar", length: 255, nullable: true })
  experience_required?: string;

  @Column({ type: "varchar", length: 20, default: JobStatus.DRAFT })
  status: JobStatus;

  @Column({
    type: "varchar",
    length: 30,
    default: ApplicationType.EASY_APPLY,
  })
  application_type: ApplicationType;

  @Column({ type: "varchar", length: 255, nullable: true })
  application_email?: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  application_external_url?: string;

  @Column({ type: "timestamptz" })
  expires_at: Date;

  @Column({ name: "is_boosted", type: "boolean", default: false })
  is_boosted: boolean;

  @Column({ name: "boosted_until", type: "timestamptz", nullable: true })
  boosted_until: Date | null;

  @Column({ type: "varchar", length: 50, nullable: true })
  source?: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  external_id?: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  source_url?: string;
}
