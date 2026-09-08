import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { Collections } from "@/common";
import { User } from "../user/user.entity";
import { TalentSearchPayload } from "@/domain/talent-profile/interface/talent-profile.interface";

@Entity(Collections.TALENT_SAVED_SEARCHES)
@Index(["user_id"])
export class TalentSavedSearch extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "jsonb", default: {} })
  criteria!: TalentSearchPayload;

  @Column({ name: "last_run_at", type: "timestamptz", nullable: true })
  last_run_at!: Date | null;
}
