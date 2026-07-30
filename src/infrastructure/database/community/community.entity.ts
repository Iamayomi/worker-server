import {
  Entity, Column, Index, PrimaryGeneratedColumn,
  CreateDateColumn, UpdateDateColumn,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.COMMUNITIES)
@Index(["name"])
export class CommunityEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "created_by" })
  @Index()
  createdBy: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "varchar", length: 512, nullable: true, name: "cover_image" })
  coverImage: string;

  @Column({ type: "boolean", default: true, name: "is_public" })
  isPublic: boolean;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updatedAt: Date;
}
