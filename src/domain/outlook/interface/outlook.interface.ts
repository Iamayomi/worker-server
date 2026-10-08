export interface OutlookStatusData {
  connected: boolean;
  outlookEmail?: string;
  scopes?: string[];
}

export interface OutlookAuthUrlData {
  authUrl: string;
}

export interface OutlookCallbackInput {
  code: string;
  state: string;
}

export interface OutlookCallbackResult {
  success: boolean;
  userId?: string;
  email?: string;
  reason?: string;
}

export interface OutlookListMessagesInput {
  userId: string;
  query?: string;
  maxResults?: number;
  pageToken?: string;
  folderId?: string;
}

export interface OutlookListMessagesResult {
  messages: Array<{
    id: string;
    subject: string;
    from: string;
    to: string;
    cc?: string;
    date: string;
    snippet: string;
    body: string;
    htmlBody?: string;
    hasAttachment?: boolean;
    threadId?: string;
  }>;
  nextPageToken?: string;
  resultSizeEstimate: number;
}

export interface OutlookMessageData {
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
  threadId?: string;
}

export interface OutlookThreadData {
  id: string;
  snippet: string;
  messages: OutlookMessageData[];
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

export interface OutlookFolderData {
  id: string;
  displayName: string;
}
