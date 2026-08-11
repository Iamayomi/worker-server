import { Entity, Column, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";
import { TalentProfile } from "../talent-profile/talent-profile.entity";

@Entity(Collections.EDUCATIONS)
@Index(["talent_profile_id"])
export class Education extends BaseEntity {
  @Column({ name: "talent_profile_id", type: "uuid" })
  talent_profile_id: string;

  @Column({ type: "varchar" })
  institution: string;

  @Column({ type: "varchar" })
  degree: string;

  @Column({ name: "field_of_study", type: "varchar", nullable: true })
  field_of_study?: string | null;

  @Column({ name: "start_date", type: "date" })
  start_date: Date;

  @Column({ name: "end_date", type: "date", nullable: true })
  end_date?: Date | null;

  @Column({ name: "is_current", type: "boolean", default: false })
  is_current: boolean;

  @Column({ type: "varchar", nullable: true })
  grade?: string | null;

  @Column({ type: "text", nullable: true })
  description?: string | null;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talent_profile: TalentProfile;
}
