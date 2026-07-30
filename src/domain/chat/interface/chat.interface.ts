import { ConversationType, MessageStatus, PaginationMetadata } from "@/common";

export interface ConversationProps {
  id?: string;
  type: ConversationType;
  created_at: Date;
  updated_at: Date;
}

export interface ConversationData {
  id: string;
  type: ConversationType;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageProps {
  id?: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  status: MessageStatus;
  created_at: Date;
  updated_at: Date;
}

export interface MessageData {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  status: MessageStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationParticipantProps {
  id?: string;
  conversation_id: string;
  user_id: string;
  last_read_at: Date | null;
  created_at: Date;
}

export interface ConversationParticipantData {
  id: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  createdAt: Date;
}

export interface SendMessageData {
  message: MessageData;
}

export interface MarkAsReadData {
  count: number;
}

export interface CreateConversationData {
  conversation: ConversationData;
}

export interface GetConversationsData {
  conversations: ConversationData[];
}

export interface GetMessagesData {
  messages: MessageData[];
  pagination: PaginationMetadata;
}

export interface ParticipantItem {
  id: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  createdAt: Date;
}

export interface GetParticipantsData {
  participants: ParticipantItem[];
  otherUserId: string | null;
}
