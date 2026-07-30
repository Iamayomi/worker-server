import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from "typeorm";
import { Collections, EmploymentType, WorkPreference, JobStatus } from "@/common";

@Entity(Collections.JOBS)
@Index(["client_id"])
@Index(["status"])
@Index(["employment_type"])
export class JobEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "client_profile_id" })
  client_id: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "text" })
  description: string;

  @Column({ type: "varchar", length: 20 })
  employment_type: EmploymentType;

  @Column({ type: "varchar", length: 20 })
  work_preference: WorkPreference;

  @Column({ type: "varchar", length: 255 })
  location: string;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  salary_min: number;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  salary_max: number;

  @Column({ type: "varchar", length: 3, nullable: true })
  currency: string;

  @Column({ type: "simple-array" })
  skills_required: string[];

  @Column({ type: "varchar", length: 255, nullable: true })
  experience_required: string;

  @Column({ type: "varchar", length: 20, default: JobStatus.DRAFT })
  status: JobStatus;

  @Column({ type: "timestamptz" })
  expires_at: Date;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date;
}
