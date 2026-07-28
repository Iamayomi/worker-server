import { UserData } from "@/domain/user/interface/user.interface";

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

export interface AuthTokensData {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export interface AuthMetadata {
  ip_address?: string;
  device_info?: string;
}

export interface LoginData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
}

export interface GoogleAuthData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
}

export interface RefreshTokenData {
  tokens: AuthTokensData;
}

export interface ForgotPasswordData {
  reference: string;
}

export interface InviteUserData {
  user: UserData;
  otp_reference: string;
}

export interface AcceptInviteData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
}

export interface RegisterTalentData {
  registrationId: string;
  nextStep: number;
}

export interface CompleteTalentProfileData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
  nextStep: number;
}

export interface RegisterClientData {
  registrationId: string;
  nextStep: number;
}

export interface CompleteClientProfileData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
  nextStep: number;
}

export interface RegisterPartnerData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
}
