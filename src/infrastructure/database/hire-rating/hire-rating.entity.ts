import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.HIRE_RATINGS)
@Unique(["application_id"])
@Index(["client_profile_id"])
@Index(["job_id"])
@Index(["talent_profile_id"])
export class HireRatingEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  application_id: string;

  @Column({ type: "uuid" })
  job_id: string;

  @Column({ type: "uuid" })
  talent_profile_id: string;

  @Column({ type: "uuid" })
  client_profile_id: string;

  @Column({ type: "smallint" })
  rating: number;

  @Column({ type: "text", nullable: true })
  review: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;
}
