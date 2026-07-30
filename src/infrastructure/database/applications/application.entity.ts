import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from "typeorm";
import { Collections, ApplicationStatus } from "@/common";

@Entity(Collections.APPLICATIONS)
@Index(["job_id", "talent_id"])
@Index(["status"])
export class ApplicationEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  job_id: string;

  @Column({ type: "uuid", name: "talent_profile_id" })
  talent_id: string;

  @Column({ type: "varchar", length: 20, default: ApplicationStatus.PENDING })
  status: ApplicationStatus;

  @Column({ type: "text", nullable: true })
  cover_letter: string;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  proposed_rate: number;

  @Column({ type: "varchar", length: 3, nullable: true })
  currency: string;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date;
}
