export interface GoogleCalendarStatusData {
  connected: boolean;
  googleEmail?: string;
  scopes?: string[];
}

export interface GoogleCalendarAuthUrlData {
  authUrl: string;
}

export interface GoogleCalendarCallbackInput {
  code: string;
  state: string;
}

export interface GoogleCalendarCallbackResult {
  success: boolean;
  userId?: string;
  email?: string;
  reason?: string;
}
