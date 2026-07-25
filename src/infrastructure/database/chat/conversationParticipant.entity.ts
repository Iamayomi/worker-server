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
@Unique(["conversationId", "userId"])
@Index(["userId"])
@Index(["conversationId"])
export class ConversationParticipant {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  conversationId: string;

  @Column({ type: "uuid" })
  userId: string;

  @Column({ type: "timestamptz", nullable: true })
  lastReadAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @ManyToOne(() => Conversation, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversationId" })
  conversation: Conversation;
}
