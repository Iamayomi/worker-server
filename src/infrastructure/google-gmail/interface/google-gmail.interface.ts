export interface GoogleGmailConnection {
  connected: boolean;
  googleEmail?: string;
  scopes?: string[];
}

export interface GoogleGmailExchangeCodeResult {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  email?: string;
}

export interface GoogleGmailSaveTokensInput {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  email?: string;
}

export interface GmailLabel {
  id: string;
  name: string;
  type?: string;
}

export interface GmailMessageHeader {
  name: string;
  value: string;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  labelIds?: string[];
  hasAttachment?: boolean;
}

export interface GmailAttachment {
  filename: string;
  size: number;
  mimeType?: string;
  attachmentId?: string;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  body: string;
  htmlBody?: string;
  cc?: string;
  attachments?: GmailAttachment[];
  headers?: GmailMessageHeader[];
}

export interface GetGmailThreadResult {
  id: string;
  snippet: string;
  messages: GmailMessageDetail[];
}

export interface SendGmailMessageInput {
  userId: string;
  to: string;
  subject: string;
  body: string;
  cc?: string;
  bcc?: string;
  html?: boolean;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}

export interface SendGmailMessageResult {
  id: string;
  threadId: string;
  labelIds?: string[];
}

export interface ModifyGmailMessageInput {
  userId: string;
  messageId: string;
  addLabelIds?: string[];
  removeLabelIds?: string[];
}

export interface GmailAttachmentResult {
  filename: string;
  mimeType: string;
  size: number;
  data: string;
}

export interface ListGmailMessagesInput {
  userId: string;
  query?: string;
  maxResults?: number;
  pageToken?: string;
  labelIds?: string[];
}

export interface ListGmailMessagesResult {
  messages: GmailMessageSummary[];
  nextPageToken?: string;
  resultSizeEstimate: number;
}

interface GmailMessageBody {
  data?: string;
  size?: number;
  attachmentId?: string;
}

export interface GmailMessagePart {
  mimeType?: string;
  filename?: string;
  body?: GmailMessageBody;
  parts?: GmailMessagePart[];
}

export interface GmailRawMessage {
  id?: string;
  threadId?: string;
  snippet?: string;
  labelIds?: string[];
  payload?: {
    headers?: GmailMessageHeader[];
    mimeType?: string;
    body?: GmailMessageBody;
    parts?: GmailMessagePart[];
  };
}

/**
 * Contract for the Google Gmail provider (Enterprise tier).
 * OAuth, token storage, and Gmail read operations live behind this interface so
 * use cases stay provider-agnostic.
 */
export interface IGoogleGmailService {
  generateAuthUrl(userId: string): string;
  exchangeCode(code: string): Promise<GoogleGmailExchangeCodeResult>;
  saveTokensForUser(
    userId: string,
    data: GoogleGmailSaveTokensInput,
  ): Promise<void>;
  getConnection(userId: string): Promise<GoogleGmailConnection>;
  disconnect(userId: string): Promise<void>;
  getAccessToken(userId: string): Promise<string>;
  listMessages(input: ListGmailMessagesInput): Promise<ListGmailMessagesResult>;
  getMessage(userId: string, messageId: string): Promise<GmailMessageDetail>;
  getThread(userId: string, threadId: string): Promise<GetGmailThreadResult>;
  sendMessage(input: SendGmailMessageInput): Promise<SendGmailMessageResult>;
  modifyMessage(input: ModifyGmailMessageInput): Promise<GmailMessageDetail>;
  getAttachment(
    userId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<GmailAttachmentResult>;
  listLabels(userId: string): Promise<GmailLabel[]>;
  generateState(userId: string): string;
  verifyState(state: string): string | null;
}
