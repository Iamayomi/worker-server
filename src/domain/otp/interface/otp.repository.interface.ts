import { Otp } from "../entities/otp.entity";
import { OtpType } from "@/common";

export interface IOtpRepository {
  create(otp: Otp): Promise<Otp>;
  save(otp: Otp): Promise<Otp>;
  findById(id: string): Promise<Otp | null>;
  findByReference(reference: string): Promise<Otp | null>;
  findActiveOtp(reference: string, otp: string): Promise<Otp | null>;
  findLatestByUser(userId: string, type: OtpType): Promise<Otp | null>;
  findLatestPendingByUser(userId: string, type: OtpType): Promise<Otp | null>;
  incrementAttempts(otp: Otp): Promise<Otp>;
  markVerified(otp: Otp): Promise<Otp>;
  markExpired(otp: Otp): Promise<Otp>;
  markFailed(otp: Otp): Promise<Otp>;
  invalidatePendingOtps(userId: string, type: OtpType): Promise<void>;
  exists(reference: string): Promise<boolean>;
  countPending(userId: string): Promise<number>;
}
