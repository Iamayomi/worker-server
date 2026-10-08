export interface OutlookConnection {
  connected: boolean;
  outlookEmail?: string;
  scopes?: string[];
}

export interface OutlookTokenExchangeResult {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  email?: string;
}

export interface OutlookSaveTokensInput {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  email?: string;
}

export interface OutlookMessage {
  id: string;
  subject: string;
  from: string;
  to: string;
  cc?: string;
  date: string;
  snippet: string;
  body: string;
  htmlBody?: string;
  attachments?: Array<{
    filename: string;
    size: number;
    mimeType?: string;
    attachmentId?: string;
  }>;
  hasAttachment?: boolean;
  labelIds?: string[];
  threadId?: string;
}

export interface OutlookThread {
  id: string;
  snippet: string;
  messages: OutlookMessage[];
}

export interface OutlookSendInput {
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

export interface OutlookSendResult {
  id: string;
  threadId: string;
}

export interface OutlookAttachment {
  filename: string;
  mimeType: string;
  size: number;
  data: string;
}

export interface ListOutlookMessagesInput {
  userId: string;
  query?: string;
  maxResults?: number;
  pageToken?: string;
  folderId?: string;
}

export interface ListOutlookMessagesResult {
  messages: OutlookMessage[];
  nextPageToken?: string;
  resultSizeEstimate: number;
}

export interface IOutlookService {
  generateAuthUrl(userId: string): string;
  exchangeCode(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiryDate?: number;
    email?: string;
  }>;
  saveTokensForUser(
    userId: string,
    data: {
      accessToken: string;
      refreshToken?: string;
      expiryDate?: number;
      email?: string;
    },
  ): Promise<void>;
  getConnection(
    userId: string,
  ): Promise<{ connected: boolean; outlookEmail?: string; scopes?: string[] }>;
  disconnect(userId: string): Promise<void>;
  getAccessToken(userId: string): Promise<string>;
  listMessages(input: ListOutlookMessagesInput): Promise<{
    messages: OutlookMessage[];
    nextPageToken?: string;
    resultSizeEstimate: number;
  }>;
  getMessage(userId: string, messageId: string): Promise<OutlookMessage>;
  getThread(
    userId: string,
    threadId: string,
  ): Promise<{ id: string; snippet: string; messages: OutlookMessage[] }>;
  sendMessage(
    input: OutlookSendInput,
  ): Promise<{ id: string; threadId: string }>;
  listFolders(
    userId: string,
  ): Promise<Array<{ id: string; displayName: string }>>;
  getAttachment(
    userId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<OutlookAttachment>;
  generateState(userId: string): string;
  verifyState(state: string): string | null;
}
