import { Entity, Column, Index } from "typeorm";
import { Collections, CommunityPostStatus } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.COMMUNITY_POSTS)
@Index(["community_id"])
@Index(["author_id"])
@Index(["status"])
@Index(["community_id", "created_at"])
@Index(["created_at"])
export class CommunityPostEntity extends BaseEntity {
  @Column({ type: "uuid" })
  community_id: string;

  @Column({ type: "uuid" })
  author_id: string;

  @Column({ type: "text" })
  content: string;

  @Column({ type: "simple-array", default: "" })
  media_urls: string[];

  @Column({ type: "boolean", default: true })
  is_member_post: boolean;

  @Column({
    type: "varchar",
    length: 20,
    default: CommunityPostStatus.PUBLISHED,
  })
  status: CommunityPostStatus;

  @Column({ type: "int", default: 0 })
  like_count: number;

  @Column({ type: "int", default: 0 })
  comment_count: number;
}
