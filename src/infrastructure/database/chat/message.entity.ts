import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "../base";
import { Collections } from "@/common";
import { Conversation } from "./conversation.entity";
import { User } from "../user/user.entity";

@Entity(Collections.MESSAGES)
@Index(["conversation_id", "created_at"])
@Index(["sender_id"])
export class Message extends BaseEntity {
  @Column({ name: "conversation_id", type: "uuid" })
  conversation_id!: string;

  @Column({ name: "sender_id", type: "uuid" })
  sender_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "sender_id" })
  sender: User;

  @Column({ type: "text" })
  body!: string;

  @Column({
    name: "attachment_url",
    type: "varchar",
    length: 2048,
    nullable: true,
  })
  attachment_url?: string | null;

  @Column({
    name: "attachment_name",
    type: "varchar",
    length: 512,
    nullable: true,
  })
  attachment_name?: string | null;

  @Column({
    name: "attachment_size",
    type: "bigint",
    nullable: true,
    transformer: {
      to: (value?: number | null) => (value == null ? null : value),
      from: (value: string | null) => (value == null ? null : Number(value)),
    },
  })
  attachment_size?: number | null;

  @Column({
    name: "attachment_type",
    type: "varchar",
    length: 128,
    nullable: true,
  })
  attachment_type?: string | null;

  @ManyToOne(() => Conversation, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation?: Conversation;
}
