import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  Unique,
} from "typeorm";
import { Collections } from "@/common";

@Entity(Collections.USER_BLOCKS)
@Unique("uq_user_blocks_pair", ["blocker_id", "blocked_id"])
@Index(["blocker_id"])
@Index(["blocked_id"])
export class UserBlockEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  blocker_id: string;

  @Column({ type: "uuid" })
  blocked_id: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deleted_at: Date | null;
}
