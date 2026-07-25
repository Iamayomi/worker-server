export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export interface AuthPayload {
  userId: string;
  email: string;
  roles: string[];
}
