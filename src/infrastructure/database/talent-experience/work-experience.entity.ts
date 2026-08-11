import { Entity, Column, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";
import { TalentProfile } from "../talent-profile/talent-profile.entity";

@Entity(Collections.WORK_EXPERIENCES)
@Index(["talent_profile_id"])
export class WorkExperience extends BaseEntity {
  @Column({ name: "talent_profile_id", type: "uuid" })
  talent_profile_id: string;

  @Column({ name: "company_name", type: "varchar" })
  company_name: string;

  @Column({ type: "varchar" })
  role: string;

  @Column({ type: "text", nullable: true })
  description?: string | null;

  @Column({ name: "start_date", type: "date" })
  start_date: Date;

  @Column({ name: "end_date", type: "date", nullable: true })
  end_date?: Date | null;

  @Column({ name: "is_current", type: "boolean", default: false })
  is_current: boolean;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talent_profile: TalentProfile;
}
