import { Entity, Column, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import { AccountLinkType, Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.ACCOUNT_LINKS)
@Unique("uq_account_links_user_type_value", [
  "user_id",
  "link_type",
  "link_value",
])
@Index(["link_type", "link_value"])
@Index(["user_id"])
export class AccountLink extends BaseEntity {
  @Column({ type: "uuid" })
  user_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 20 })
  link_type: AccountLinkType;

  @Column({ type: "varchar", length: 255 })
  link_value: string;

  @Column({ type: "timestamptz" })
  first_seen_at: Date;

  @Column({ type: "timestamptz" })
  last_seen_at: Date;
}
