import {
  Entity, Column, Index, PrimaryGeneratedColumn,
  CreateDateColumn,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.COMMENTS)
@Index(["postId", "createdAt"])
export class CommentEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "post_id" })
  @Index()
  postId: string;

  @Column({ type: "uuid", name: "author_id" })
  @Index()
  authorId: string;

  @Column({ type: "text" })
  content: string;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;
}
