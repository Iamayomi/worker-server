import { OtpType, OtpStatus } from "@/common";
import { IApiResponse } from "@/common/interface/response.interface";

export interface OtpProps {
  id?: string;
  reference: string;
  otp: string;
  userId: string;
  email: string;
  type: OtpType;
  status: OtpStatus;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  verifiedAt?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface OtpData {
  id: string;
  reference: string;
  userId: string;
  email: string;
  type: OtpType;
  status: OtpStatus;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  verifiedAt?: Date;
  created_at: Date;
  updated_at: Date;
}

// ============================================
// USE CASE RESPONSES
// ============================================

export interface StoreOtpResponseData {
  id: string;
  reference: string;
  otp: string;
  expiresAt: Date;
}

export type StoreOtpResponse = IApiResponse<StoreOtpResponseData>;

export interface VerifyOtpResponseData {
  verified: boolean;
  userId: string;
  type: string;
}

export type VerifyOtpResponse = IApiResponse<VerifyOtpResponseData>;

export interface VerifyOtpReferenceResponseData {
  verified: boolean;
  userId: string;
  type: string;
}

export type VerifyOtpReferenceResponse = IApiResponse<VerifyOtpReferenceResponseData>;

export interface SendOtpToEmailResponseData {
  reference: string;
  expiresAt: Date;
}

export type SendOtpToEmailResponse = IApiResponse<SendOtpToEmailResponseData>;
