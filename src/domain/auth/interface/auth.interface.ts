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
  temp_password?: boolean;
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
  next_step: number;
}

export interface RegisterPartnerData {
  registration_Id: string;
  next_step: number;
}

export interface VerifyEmailData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
}

export interface ResendVerificationData {
  reference: string;
}
