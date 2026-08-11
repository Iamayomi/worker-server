import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from "typeorm";
import {
  Collections,
  EmploymentType,
  WorkPreference,
  ProfileVisibility,
} from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.TALENT_PROFILES)
@Unique(["user_id"])
@Index(["user_id"])
@Index(["employment_type"])
@Index(["work_preference"])
@Index(["country"])
@Index(["years_of_experience"])
@Index(["visibility"])
export class TalentProfile extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 100 })
  first_name: string;

  @Column({ type: "varchar", length: 100 })
  last_name: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  country?: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  state_of_residence?: string;

  @Column({ type: "varchar", length: 50, nullable: true })
  gender?: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone?: string;

  @Column({ type: "varchar", length: 200, nullable: true })
  professional_title?: string;

  @Column({ type: "text", nullable: true })
  bio?: string;

  @Column({ type: "smallint", nullable: true })
  years_of_experience?: number;

  @Column({ type: "varchar", length: 50, nullable: true })
  employment_type?: EmploymentType;

  @Column({ type: "varchar", length: 50, nullable: true })
  work_preference?: WorkPreference;

  @Column({ type: "text", array: true, nullable: true })
  skills?: string[];

  @Column({ type: "text", nullable: true })
  resume_url?: string;

  @Column({ type: "text", nullable: true })
  portfolio_url?: string;

  @Column({ type: "text", nullable: true })
  linkedin_url?: string;

  @Column({ type: "text", nullable: true })
  avatar_url?: string;

  @Column({ type: "varchar", length: 20, default: ProfileVisibility.PUBLIC })
  visibility: ProfileVisibility;
}
