export interface GoogleGmailConnection {
  connected: boolean;
  googleEmail?: string;
  scopes?: string[];
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet: string;
  subject: string;
  from: string;
  date: string;
  hasAttachment: boolean;
}

export interface GmailMessageDetails {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  body: string;
  htmlBody?: string;
  attachments?: Array<{
    filename: string;
    size: number;
    attachmentId: string;
  }>;
}

export interface GoogleGmailReadInput {
  userId: string;
  query?: string;
  maxResults?: number;
}

export interface GoogleGmailReadResult {
  messages: GmailMessageSummary[];
  nextPageToken?: string;
}

export interface GoogleGmailMessageReadResult {
  message: GmailMessageDetails;
}

export interface IGoogleGmailService {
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
  getConnection(userId: string): Promise<GoogleGmailConnection>;
  disconnect(userId: string): Promise<void>;
  getAccessToken(userId: string): Promise<string>;
  listMessages(
    userId: string,
    query: string,
    maxResults?: number,
  ): Promise<GmailMessageSummary[]>;
  getMessageDetails(
    userId: string,
    messageId: string,
  ): Promise<GmailMessageDetails>;
}
