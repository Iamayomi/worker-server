import { ConversationType, MessageStatus } from "@/common";

export interface ConversationProps {
  id?: string;
  type: ConversationType;
  created_at: Date;
  updated_at: Date;
}

export interface ConversationData {
  id: string;
  type: ConversationType;
  created_at: Date;
  updated_at: Date;
}

export interface MessageProps {
  id?: string;
  conversationId: string;
  senderId: string;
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
  created_at: Date;
  updated_at: Date;
}

export interface ConversationParticipantProps {
  id?: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  created_at: Date;
}

export interface ConversationParticipantData {
  id: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  created_at: Date;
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
  total: number;
  page: number;
  limit: number;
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
