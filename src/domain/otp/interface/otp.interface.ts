import { OtpType, OtpStatus } from "@/common";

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

export interface OtpResponse {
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

export interface SendOtpInput {
  userId: string;
  email: string;
  type: OtpType;
}

export interface VerifyOtpInput {
  email: string;
  code: string;
}

export interface VerifyOtpReferenceInput {
  reference: string;
  code: string;
}

export interface StoreOtpInput {
  userId: string;
  email: string;
  type: OtpType;
}
