import { ConversationType, MessageStatus } from "@/common";
import { IApiResponse } from "@/common/interface/response.interface";

// ============================================
// ENTITIES
// ============================================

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

// ============================================
// USE CASE RESPONSES
// ============================================

export interface SendMessageResponseData {
  message: MessageData;
}

export type SendMessageResponse = IApiResponse<SendMessageResponseData>;

export interface MarkAsReadResponseData {
  count: number;
}

export type MarkAsReadResponse = IApiResponse<MarkAsReadResponseData>;

export interface CreateConversationResponseData {
  conversation: ConversationData;
}

export type CreateConversationResponse = IApiResponse<CreateConversationResponseData>;

export interface GetConversationsResponseData {
  conversations: ConversationData[];
}

export type GetConversationsResponse = IApiResponse<GetConversationsResponseData>;

export interface GetMessagesResponseData {
  messages: MessageData[];
  total: number;
  page: number;
  limit: number;
}

export type GetMessagesResponse = IApiResponse<GetMessagesResponseData>;

export interface ParticipantItem {
  id: string;
  conversationId: string;
  userId: string;
  lastReadAt: Date | null;
  createdAt: Date;
}

export interface GetParticipantsResponseData {
  participants: ParticipantItem[];
  otherUserId: string | null;
}

export type GetParticipantsResponse = IApiResponse<GetParticipantsResponseData>;
