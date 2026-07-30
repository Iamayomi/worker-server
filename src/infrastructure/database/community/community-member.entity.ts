import {
  Entity, Column, Index, PrimaryGeneratedColumn,
  CreateDateColumn, Unique,
} from "typeorm";
import { Collections } from "@/common";

export enum CommunityRole {
  ADMIN = "admin",
  MODERATOR = "moderator",
  MEMBER = "member",
}

@Entity(Collections.COMMUNITY_MEMBERS)
@Unique(["communityId", "userId"])
@Index(["userId"])
@Index(["communityId"])
export class CommunityMemberEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "community_id" })
  @Index()
  communityId: string;

  @Column({ type: "uuid", name: "user_id" })
  @Index()
  userId: string;

  @Column({ type: "enum", enum: CommunityRole, default: CommunityRole.MEMBER })
  role: CommunityRole;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;
}
