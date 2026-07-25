import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IOtpRepository } from "../interface/otp.repository.interface";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
} from "@/common/responses";
import { OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { VerifyOtpInput } from "../interface";

@Injectable()
export class VerifyOtpUseCase {
  private readonly logger = new StructuredLogger(VerifyOtpUseCase.name);

  constructor(
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: IOtpRepository,
  ) {}

  async execute(input: VerifyOtpInput) {
    try {
      const { email, code } = input;

      const otpEntity = await this.otpRepo.findLatestPendingByUser(
        email, // will be filtered by email in repo
        undefined as any,
      );

      // Find the latest pending OTP for this email
      const allPending = await (this.otpRepo as any).repository?.find({
        where: { email, status: "pending" },
        order: { createdAt: "DESC" },
        take: 1,
      });

      if (!allPending || allPending.length === 0) {
        return ResponseBuilder.error(
          createNotFoundError("OTP", "email", "No pending OTP found for this email"),
        );
      }

      const otpRecord = allPending[0];

      if (otpRecord.isExpired?.() || new Date() > otpRecord.expiresAt) {
        await this.otpRepo.markExpired(otpRecord);
        return ResponseBuilder.error(
          createBadRequestError("OTP has expired"),
        );
      }

      if (otpRecord.otp !== code) {
        const updated = otpRecord.incrementAttempts?.() || otpRecord;
        await this.otpRepo.save(updated);
        return ResponseBuilder.error(
          createBadRequestError("Invalid OTP code"),
        );
      }

      const verified = otpRecord.markVerified?.() || otpRecord;
      await this.otpRepo.markVerified(verified);

      this.logger.info("OTP verified successfully", {
        email,
        type: otpRecord.type,
      });

      return ResponseBuilder.success(
        { verified: true, userId: otpRecord.userId, type: otpRecord.type },
        "OTP verified successfully",
      );
    } catch (error) {
      this.logger.error("Verify OTP failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to verify OTP");
    }
  }
}
