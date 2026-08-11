import { Entity, Column, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.USER_FOLLOWS)
@Index("idx_user_follows_follower", ["follower_id", "followed_id"])
@Index("idx_user_follows_followed", ["followed_id", "follower_id"])
export class UserFollow extends BaseEntity {
  @Column({ type: "uuid" })
  follower_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "follower_id" })
  follower: User;

  @Column({ type: "uuid" })
  followed_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "followed_id" })
  followed: User;
}
