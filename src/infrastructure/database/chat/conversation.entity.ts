import { Column, Entity, Index } from "typeorm";
import { BaseEntity } from "../base";
import { Collections } from "@/common";

@Entity(Collections.CONVERSATIONS)
@Index(["last_message_at"])
export class ConversationEntity extends BaseEntity {
  @Column({ name: "job_id", type: "uuid", nullable: true })
  job_id?: string;

  @Column({ name: "created_by", type: "uuid" })
  created_by!: string;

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
