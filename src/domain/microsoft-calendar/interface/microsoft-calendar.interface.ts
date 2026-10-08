export interface MicrosoftCalendarConnection {
  connected: boolean;
  email?: string;
  scopes?: string[];
}

export interface MicrosoftCalendarAuthUrlData {
  authUrl: string;
}

export interface MicrosoftCalendarStatusData {
  connected: boolean;
  email?: string;
}

export interface MicrosoftCalendarCallbackInput {
  code: string;
  state: string;
}

export interface MicrosoftCalendarCallbackResult {
  success: boolean;
  userId: string;
  email?: string;
}

export interface MicrosoftCalendarTokenData {
  id?: string;
  user_id: string;
  email?: string;
  access_token_enc: string;
  refresh_token_enc?: string;
  expires_at?: Date;
  scopes?: string[];
  created_at: Date;
  updated_at: Date;
}
