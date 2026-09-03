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
  date: string;
  snippet: string;
  body: string;
  labelIds?: string[];
};

export type GmailLabelsData = Array<{
  id: string;
  name: string;
  type?: string;
}>;
