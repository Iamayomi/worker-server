import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { BaseEntity } from "../base";
import { Collections } from "@/common";
import { Conversation } from "./conversation.entity";
import { User } from "../user/user.entity";

@Entity(Collections.CONVERSATION_PARTICIPANTS)
@Unique(["conversation_id", "user_id"])
@Index(["conversation_id"])
@Index(["user_id"])
export class ConversationParticipant extends BaseEntity {
  @Column({ name: "conversation_id", type: "uuid" })
  conversation_id!: string;

  @Column({ name: "user_id", type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "last_read_at", type: "timestamptz", nullable: true })
  last_read_at?: Date | null;

  @ManyToOne(() => Conversation, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation?: Conversation;
}
