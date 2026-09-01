import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
} from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";
import { Job } from "../jobs/job.entity";
import { ClientProfile } from "../client-profile/client-profile.entity";
import { User } from "../user/user.entity";

@Entity(Collections.JOB_RISK_ASSESSMENTS)
@Index(["client_profile_id"])
@Index(["status"])
@Index(["risk_level"])
export class JobRiskAssessment extends BaseEntity {
  @Column({ name: "job_id", type: "uuid" })
  job_id: string;

  @Column({ name: "client_profile_id", type: "uuid" })
  client_profile_id: string;

  @Column({ name: "risk_score", type: "integer", default: 0 })
  risk_score: number;

  @Column({ name: "risk_level", type: "varchar", length: 20, default: "none" })
  risk_level: string;

  @Column({ name: "status", type: "varchar", length: 30, default: "pass" })
  status: string;

  @Column({ name: "signals", type: "jsonb", default: [] })
  signals: Record<string, unknown>[];

  @Column({ name: "reviewed_by", type: "uuid", nullable: true })
  reviewed_by?: string | null;

  @Column({ name: "reviewed_at", type: "timestamptz", nullable: true })
  reviewed_at?: Date | null;

  @Column({ name: "admin_note", type: "text", nullable: true })
  admin_note?: string | null;

  @OneToOne(() => Job, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job: Job;

  @ManyToOne(() => ClientProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_profile_id" })
  client_profile: ClientProfile;

  @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "reviewed_by" })
  reviewer?: User;
}
