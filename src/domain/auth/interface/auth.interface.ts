import { UserData } from "@/domain/user/interface/user.interface";
import { ClientProfileData } from "@/domain/client-profile/interface/client-profile.interface";
import { TalentProfileData } from "@/domain/talent-profile/interface/talent-profile.interface";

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
  profile_complete: boolean;
}

export interface CompleteTalentProfileData {
  user: UserData;
  profile: TalentProfileData;
}

export interface CompleteClientProfileData {
  user: UserData;
  profile: ClientProfileData;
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
  user: UserData;
  otp_reference?: string;
  tokens?: AuthTokensData;
  session_id?: string;
  profile_complete?: boolean;
}

export interface RegisterClientData {
  user: UserData;
  otp_reference?: string;
  tokens?: AuthTokensData;
  session_id?: string;
  profile_complete?: boolean;
}

export interface VerifyEmailData {
  user: UserData;
  tokens: AuthTokensData;
  session_id: string;
}

export interface ResendVerificationData {
  reference: string;
}
