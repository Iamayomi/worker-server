import { ConversationStatus } from "@/common";

export interface ParticipantSummary {
  userId: string;
  email: string;
  accountType?: string;
  name?: string;
  avatarUrl?: string;
  isOnline?: boolean;
}

export interface MessageData {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  senderEmail?: string;
  body: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: number;
  attachmentType?: string;
  createdAt: string;
}

export interface ConversationMessagesData {
  items: MessageData[];
  hasMore: boolean;
  nextCursor?: string;
}

export interface LastMessageSummary {
  id?: string;
  body?: string;
  senderId?: string;
  createdAt?: string;
}

export interface ConversationSummaryData {
  id: string;
  jobId?: string;
  jobTitle?: string;
  participant: ParticipantSummary;
  lastMessage: LastMessageSummary | null;
  status: ConversationStatus;
  createdBy: string;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationData {
  id: string;
  jobId?: string;
  jobTitle?: string;
  participants: ParticipantSummary[];
  status: ConversationStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnreadCountData {
  total: number;
}

export interface IPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SearchPeopleItemData {
  userId: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  accountType: string;
  isOnline?: boolean;
}

export interface SearchPeopleData {
  items: SearchPeopleItemData[];
}

export interface ConversationProps {
  id?: string;
  job_id?: string;
  created_by: string;
  status?: ConversationStatus;
  last_message_at?: Date | null;
  last_message_preview?: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface MessageProps {
  id?: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachment_url?: string | null;
  attachment_name?: string | null;
  attachment_size?: number | null;
  attachment_type?: string | null;
  created_at: Date;
  updated_at: Date;
}
