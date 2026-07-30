import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from "typeorm";
import { Collections } from "@/common";
import { Conversation } from "./conversation.entity";

@Entity(Collections.CONVERSATION_PARTICIPANTS)
@Unique(["conversation_id", "user_id"])
@Index(["user_id"])
@Index(["conversation_id"])
export class ConversationParticipant {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  conversation_id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @Column({ type: "timestamptz", nullable: true })
  last_read_at: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at: Date;

  @ManyToOne(() => Conversation, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation: Conversation;
}
