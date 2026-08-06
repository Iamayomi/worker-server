import { Entity, Column, Unique, Index } from "typeorm";
import {
  Collections,
  EmploymentType,
  WorkPreference,
  JobStatus,
  ApplicationType,
} from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.JOBS)
@Unique(["client_profile_id", "title"])
@Unique(["slug"])
@Index(["client_profile_id"])
@Index(["slug"])
@Index(["status"])
@Index(["category"])
@Index(["employment_type"])
@Index(["work_preference"])
@Index(["created_at"])
export class JobEntity extends BaseEntity {
  @Column({ type: "uuid" })
  client_profile_id: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "varchar", length: 255 })
  slug: string;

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
}
