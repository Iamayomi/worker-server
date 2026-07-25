import { OtpCode } from "./otp.entity";
import { OtpType } from "@/common";

export interface IOtpRepository {
  create(data: Partial<OtpCode>): Promise<OtpCode>;

  save(otp: OtpCode): Promise<OtpCode>;

  findById(id: string): Promise<OtpCode | null>;

  findByReference(reference: string): Promise<OtpCode | null>;

  findActiveOtp(reference: string, otp: string): Promise<OtpCode | null>;

  findLatestByUser(userId: string, type: OtpType): Promise<OtpCode | null>;

  findLatestPendingByUser(
    userId: string,
    type: OtpType,
  ): Promise<OtpCode | null>;

  incrementAttempts(otp: OtpCode): Promise<OtpCode>;

  markVerified(otp: OtpCode): Promise<OtpCode>;

  markExpired(otp: OtpCode): Promise<OtpCode>;

  markFailed(otp: OtpCode): Promise<OtpCode>;

  invalidatePendingOtps(userId: string, type: OtpType): Promise<void>;

  deleteExpired(): Promise<void>;

  deleteByUser(userId: string): Promise<void>;

  exists(reference: string): Promise<boolean>;

  countPending(userId: string): Promise<number>;
}
