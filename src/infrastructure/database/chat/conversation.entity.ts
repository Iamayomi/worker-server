import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { Collections, ConversationStatus } from "@/common";
import { User } from "../user/user.entity";
import { Job } from "../jobs/job.entity";

@Entity(Collections.CONVERSATIONS)
@Index(["last_message_at"])
@Index(["status"])
export class Conversation extends BaseEntity {
  @Column({ name: "job_id", type: "uuid", nullable: true })
  job_id?: string;

  @ManyToOne(() => Job, { onDelete: "SET NULL" })
  @JoinColumn({ name: "job_id" })
  job?: Job;

  @Column({ name: "created_by", type: "uuid" })
  created_by!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "created_by" })
  createdBy: User;

  @Column({
    name: "status",
    type: "varchar",
    length: 20,
    default: ConversationStatus.ACCEPTED,
  })
  status!: ConversationStatus;

  @Column({ name: "last_message_at", type: "timestamptz", nullable: true })
  last_message_at?: Date | null;

  @Column({
    name: "last_message_preview",
    type: "varchar",
    length: 500,
    nullable: true,
  })
  last_message_preview?: string | null;
}
