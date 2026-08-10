import { Entity, Column, Unique, Index } from "typeorm";
import { Collections, CommunityRole, CommunityMemberStatus } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.COMMUNITY_MEMBERS)
@Unique(["community_id", "user_id"])
@Index(["community_id"])
@Index(["user_id"])
@Index(["role"])
@Index(["status"])
export class CommunityMemberEntity extends BaseEntity {
  @Column({ type: "uuid" })
  community_id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "varchar", length: 20, default: CommunityRole.MEMBER })
  role: CommunityRole;

  @Column({
    type: "varchar",
    length: 20,
    default: CommunityMemberStatus.ACTIVE,
  })
  status: CommunityMemberStatus;
}
