import { Conversation } from "../entities/conversation.entity";
import { Message } from "../entities/message.entity";
import { ConversationParticipant } from "../entities/conversation-participant.entity";
import { MessageStatus } from "@/common";

export interface IConversationRepository {
  findById(id: string): Promise<Conversation | null>;
  getOrCreateBetweenUsers(
    userId1: string,
    userId2: string,
  ): Promise<Conversation>;
  getConversationsForUser(userId: string): Promise<Conversation[]>;
  getParticipants(conversationId: string): Promise<ConversationParticipant[]>;
  isParticipant(conversationId: string, userId: string): Promise<boolean>;
}

export interface IMessageRepository {
  findById(id: string): Promise<Message | null>;
  createMessage(
    conversationId: string,
    senderId: string,
    content: string,
  ): Promise<Message>;
  getMessages(
    conversationId: string,
    page: number,
    limit: number,
  ): Promise<{ messages: Message[]; total: number }>;
  updateStatus(messageId: string, status: MessageStatus): Promise<void>;
  markAsRead(conversationId: string, userId: string): Promise<number>;
}
