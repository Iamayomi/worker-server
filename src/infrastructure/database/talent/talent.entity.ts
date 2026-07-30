import { Entity, Column, Unique, Index } from "typeorm";
import { Collections, EmploymentType, WorkPreference } from "@/common";
import { BaseEntity } from "../base/base-entity";

@Entity(Collections.TALENT_PROFILES)
@Unique(["user_id"])
@Index(["user_id"])
@Index(["employment_type"])
@Index(["work_preference"])
@Index(["country"])
@Index(["years_of_experience"])
export class TalentEntity extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 100 })
  first_name: string;

  @Column({ type: "varchar", length: 100 })
  last_name: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  country: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone: string;

  @Column({ type: "varchar", length: 200, nullable: true })
  professional_title: string;

  @Column({ type: "text", nullable: true })
  bio: string;

  @Column({ type: "smallint", nullable: true })
  years_of_experience: number;

  @Column({ type: "varchar", length: 50, nullable: true })
  employment_type: EmploymentType;

  @Column({ type: "varchar", length: 50, nullable: true })
  work_preference: WorkPreference;

  @Column({ type: "simple-array", nullable: true })
  skills: string[];

  @Column({ type: "text", nullable: true })
  resume_url: string;

  @Column({ type: "text", nullable: true })
  portfolio_url: string;

  @Column({ type: "text", nullable: true })
  linkedin_url: string;

  @Column({ type: "text", nullable: true })
  github_url: string;

  @Column({ type: "text", nullable: true })
  avatar_url: string;

  @Column({ type: "jsonb", nullable: true })
  languages: string[];

  @Column({ type: "varchar", length: 20, nullable: true })
  availability_status: string;
}
