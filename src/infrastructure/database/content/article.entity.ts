import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from "typeorm";
import { Collections, ContentStatus } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.ARTICLES)
@Unique(["slug"])
@Index(["status"])
@Index(["category"])
@Index(["published_at"])
@Index(["created_at"])
export class Article extends BaseEntity {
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

  @Column({ type: "varchar", length: 20, default: ContentStatus.DRAFT })
  status: ContentStatus;

  @Column({ type: "uuid", nullable: true })
  author_id?: string;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "author_id" })
  author: User;

  @Column({ type: "timestamptz", nullable: true })
  published_at?: Date;
}
