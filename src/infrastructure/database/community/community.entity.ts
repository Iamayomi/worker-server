import { Entity, Column, Unique, Index } from "typeorm";
import {
  Collections,
  CommunityStatus,
  CommunityVisibility,
  CommunityPostPolicy,
} from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.COMMUNITIES)
@Unique(["name"])
@Index(["owner_id"])
@Index(["status"])
@Index(["visibility"])
@Index(["created_at"])
export class CommunityEntity extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ type: "varchar", length: 2048, nullable: true })
  cover_image?: string;

  @Column({
    type: "varchar",
    length: 20,
    default: CommunityVisibility.PUBLIC,
  })
  visibility: CommunityVisibility;

  @Column({
    type: "varchar",
    length: 30,
    default: CommunityPostPolicy.MEMBERS_ONLY,
  })
  post_policy: CommunityPostPolicy;

  @Column({ type: "varchar", length: 20, default: CommunityStatus.ACTIVE })
  status: CommunityStatus;

  @Column({ type: "uuid" })
  owner_id: string;

  @Column({ type: "int", default: 0 })
  member_count: number;
}
