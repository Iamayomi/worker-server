export interface GmailStatusData {
  connected: boolean;
  googleEmail?: string;
  scopes?: string[];
}

export interface GmailAuthUrlData {
  authUrl: string;
}

export interface GmailCallbackInput {
  code: string;
  state: string;
}

export interface GmailCallbackResult {
  success: boolean;
  userId?: string;
  email?: string;
  reason?: string;
}

export type GmailListMessagesData = {
  messages: Array<{
    id: string;
    threadId: string;
    subject: string;
    from: string;
    to: string;
    date: string;
    snippet: string;
    hasAttachment?: boolean;
    labelIds?: string[];
  }>;
  nextPageToken?: string;
  resultSizeEstimate: number;
};

export type GmailMessageDetailData = {
  id: string;
  threadId: string;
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
};

export type GmailThreadData = {
  id: string;
  snippet: string;
  messages: GmailMessageDetailData[];
};

export type GmailSendData = {
  id: string;
  threadId: string;
  labelIds?: string[];
};

export type GmailAttachmentData = {
  filename: string;
  mimeType: string;
  size: number;
  data: string;
};

export type GmailLabelsData = Array<{
  id: string;
  name: string;
  type?: string;
}>;
