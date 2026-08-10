import { Entity, Column, Index } from "typeorm";
import { Collections, CommunityCommentStatus } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.COMMUNITY_COMMENTS)
@Index(["post_id"])
@Index(["author_id"])
@Index(["post_id", "created_at"])
export class CommunityCommentEntity extends BaseEntity {
  @Column({ type: "uuid" })
  post_id: string;

  @Column({ type: "uuid" })
  author_id: string;

  @Column({ type: "text" })
  content: string;

  @Column({
    type: "varchar",
    length: 20,
    default: CommunityCommentStatus.ACTIVE,
  })
  status: CommunityCommentStatus;
}
