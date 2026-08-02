import { Entity, Column, Unique, Index } from "typeorm";
import { Collections, PostStatus } from "@/common";
import { BaseEntity } from "../base";

@Entity(Collections.POSTS)
@Unique(["slug"])
@Index(["status"])
@Index(["category"])
@Index(["published_at"])
@Index(["created_at"])
export class PostEntity extends BaseEntity {
  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "varchar", length: 255 })
  slug: string;

  @Column({ type: "text", nullable: true })
  excerpt?: string;

  @Column({ type: "text" })
  content: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  cover_image?: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  category?: string;

  @Column({ type: "simple-array" })
  tags: string[];

  @Column({ type: "varchar", length: 20, default: PostStatus.DRAFT })
  status: PostStatus;

  @Column({ type: "uuid", nullable: true })
  author_id?: string;

  @Column({ type: "timestamptz", nullable: true })
  published_at?: Date;
}
