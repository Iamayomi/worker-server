import {
  Entity, Column, Index, PrimaryGeneratedColumn,
  CreateDateColumn, UpdateDateColumn,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.POSTS)
@Index(["communityId", "createdAt"])
export class PostEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "community_id" })
  @Index()
  communityId: string;

  @Column({ type: "uuid", name: "author_id" })
  @Index()
  authorId: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "text" })
  content: string;

  @Column({ type: "simple-array", nullable: true, name: "media_urls" })
  mediaUrls: string[];

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updatedAt: Date;
}
