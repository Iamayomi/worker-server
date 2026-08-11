import { Entity, Column, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base/base-entity";
import { Collections } from "@/common";
import { TalentProfile } from "../talent-profile/talent-profile.entity";

@Entity(Collections.CERTIFICATIONS)
@Index(["talent_profile_id"])
export class Certification extends BaseEntity {
  @Column({ name: "talent_profile_id", type: "uuid" })
  talent_profile_id: string;

  @Column({ type: "varchar" })
  name: string;

  @Column({ type: "varchar" })
  issuer: string;

  @Column({ name: "issue_date", type: "date" })
  issue_date: Date;

  @Column({ name: "expiry_date", type: "date", nullable: true })
  expiry_date?: Date | null;

  @Column({ name: "credential_url", type: "varchar", nullable: true })
  credential_url?: string | null;

  @Column({ name: "credential_id", type: "varchar", nullable: true })
  credential_id?: string | null;

  @Column({ type: "text", nullable: true })
  description?: string | null;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talent_profile: TalentProfile;
}
