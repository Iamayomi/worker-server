import { Entity, Column, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import { Collections } from "@/common";
import { BaseEntity } from "../base";
import { User } from "../user/user.entity";

@Entity(Collections.USER_BLOCKS)
@Unique("uq_user_blocks_pair", ["blocker_id", "blocked_id"])
@Index(["blocker_id"])
@Index(["blocked_id"])
export class UserBlock extends BaseEntity {
  @Column({ type: "uuid" })
  blocker_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "blocker_id" })
  blocker: User;

  @Column({ type: "uuid" })
  blocked_id: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "blocked_id" })
  blocked: User;

  @Column({ type: "varchar", length: 255, nullable: true })
  reason: string | null;
}
