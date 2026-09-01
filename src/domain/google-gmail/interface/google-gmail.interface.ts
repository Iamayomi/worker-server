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

export interface GoogleGmailTokenData {
  googleEmail?: string;
  accessTokenEnc: string;
  refreshTokenEnc?: string;
  expiresAt?: Date;
  scopes?: string[];
}
