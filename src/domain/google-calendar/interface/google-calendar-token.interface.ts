export interface GoogleCalendarTokenData {
  id?: string;
  user_id: string;
  google_gmail?: string;
  access_token_enc: string;
  refresh_token_enc?: string;
  expires_at?: Date;
  scopes?: string[];
  created_at: Date;
  updated_at: Date;
}
