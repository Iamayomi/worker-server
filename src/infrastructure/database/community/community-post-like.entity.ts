import { Entity, Column, Unique, Index } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.COMMUNITY_POST_LIKES)
@Unique(["post_id", "user_id"])
@Index(["post_id"])
@Index(["user_id"])
export class CommunityPostLikeEntity extends BaseEntity {
  @Column({ type: "uuid" })
  post_id: string;

  @Column({ type: "uuid" })
  user_id: string;
}
