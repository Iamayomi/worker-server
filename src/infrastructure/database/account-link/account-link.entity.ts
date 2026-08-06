import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from "typeorm";
import { AccountLinkType, Collections } from "@/common";

@Entity(Collections.ACCOUNT_LINKS)
@Unique("uq_account_links_user_type_value", [
  "user_id",
  "link_type",
  "link_value",
])
@Index(["link_type", "link_value"])
@Index(["user_id"])
export class AccountLinkEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 20 })
  link_type: AccountLinkType;

  @Column({ type: "varchar", length: 255 })
  link_value: string;

  @Column({ type: "timestamptz" })
  first_seen_at: Date;

  @Column({ type: "timestamptz" })
  last_seen_at: Date;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;
}
