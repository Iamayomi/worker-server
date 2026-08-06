import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.USER_FOLLOWS)
@Index("idx_user_follows_follower", ["follower_id", "followed_id"])
@Index("idx_user_follows_followed", ["followed_id", "follower_id"])
export class UserFollowEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  follower_id: string;

  @Column({ type: "uuid" })
  followed_id: string;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date | null;
}
