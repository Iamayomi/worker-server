import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { Collections } from "@/common";
import { User } from "../user/user.entity";
import { TalentProfile } from "../talent-profile/talent-profile.entity";

export enum TalentOutreachStatus {
  SENT = "sent",
  READ = "read",
  REPLIED = "replied",
}

@Entity(Collections.TALENT_OUTREACH)
@Index(["client_user_id"])
@Index(["talent_user_id"])
@Index(["talent_profile_id"])
export class TalentOutreach extends BaseEntity {
  @Column({ name: "client_user_id", type: "uuid" })
  client_user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "client_user_id" })
  clientUser!: User;

  @Column({ name: "talent_user_id", type: "uuid" })
  talent_user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_user_id" })
  talentUser!: User;

  @Column({ name: "talent_profile_id", type: "uuid" })
  talent_profile_id!: string;

  @ManyToOne(() => TalentProfile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "talent_profile_id" })
  talentProfile!: TalentProfile;

  @Column({ name: "role_title", type: "varchar", length: 255 })
  role_title!: string;

  @Column({ type: "text" })
  message!: string;

  @Column({ name: "salary_min", type: "numeric", nullable: true })
  salary_min!: number | null;

  @Column({ name: "salary_max", type: "numeric", nullable: true })
  salary_max!: number | null;

  @Column({
    name: "salary_currency",
    type: "varchar",
    length: 5,
    default: "NGN",
  })
  salary_currency!: string;

  @Column({
    name: "work_preference",
    type: "varchar",
    length: 50,
    nullable: true,
  })
  work_preference!: string | null;

  @Column({ type: "varchar", length: 20, default: TalentOutreachStatus.SENT })
  status!: TalentOutreachStatus;
}
