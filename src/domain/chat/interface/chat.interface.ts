import { ConversationType, MessageStatus } from "@/common";

/**
 * Conversation Properties (persistence shape)
 */
export interface ConversationProps {
  id?: string;
  type: ConversationType;
  created_at: Date;
  updated_at: Date;
}

/**
 * Conversation Response (API output)
 */
export interface ConversationResponse {
  id: string;
  type: ConversationType;
  created_at: Date;
  updated_at: Date;
}

/**
 * Message Properties (persistence shape)
 */
export interface MessageProps {
  id?: string;
  conversationId: string;
  senderId: string;
  content: string;
  status: MessageStatus;
  created_at: Date;
  updated_at: Date;
}

/**
 * Message Response (API output)
 */
export interface MessageResponse {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  status: MessageStatus;
  created_at: Date;
  updated_at: Date;
}

/**
 * Conversation Participant Properties
 */
export interface ConversationParticipantProps {
  id?: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  created_at: Date;
}

/**
 * Conversation Participant Response
 */
export interface ConversationParticipantResponse {
  id: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  created_at: Date;
}
