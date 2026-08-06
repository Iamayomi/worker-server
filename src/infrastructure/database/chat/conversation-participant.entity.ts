import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { BaseEntity } from "../base";
import { Collections } from "@/common";
import { ConversationEntity } from "./conversation.entity";

@Entity(Collections.CONVERSATION_PARTICIPANTS)
@Unique(["conversation_id", "user_id"])
@Index(["conversation_id"])
@Index(["user_id"])
export class ConversationParticipantEntity extends BaseEntity {
  @Column({ name: "conversation_id", type: "uuid" })
  conversation_id!: string;

  @Column({ name: "user_id", type: "uuid" })
  user_id!: string;

  @Column({ name: "last_read_at", type: "timestamptz", nullable: true })
  last_read_at?: Date | null;

  @ManyToOne(() => ConversationEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation?: ConversationEntity;
}
