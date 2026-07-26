import { Inject, Injectable } from "@nestjs/common";
import { OtpType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { IOtpRepository } from "@/domain/otp/interface/otp.repository.interface";
import {
  ResponseBuilder,
  createBadRequestError,
} from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { VerifyEmailDto } from "@/presentation/auth/dto";

@Injectable()
export class VerifyEmailUseCase {
  private readonly logger = new StructuredLogger(VerifyEmailUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: IOtpRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(input: VerifyEmailDto) {
    try {
      const { reference, otp, email } = input;

      const otpEntity = await this.otpRepo.findByReference(reference);
      if (!otpEntity) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid or expired verification link"),
        );
      }

      if (otpEntity.email !== email || otpEntity.type !== OtpType.EMAIL_VERIFICATION) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid verification request"),
        );
      }

      if (otpEntity.status !== "pending") {
        return ResponseBuilder.error(
          createBadRequestError("Email already verified"),
        );
      }

      if (otpEntity.isExpired()) {
        await this.otpRepo.markExpired(otpEntity);
        return ResponseBuilder.error(
          createBadRequestError("Verification link has expired"),
        );
      }

      if (otpEntity.attempts >= otpEntity.maxAttempts) {
        return ResponseBuilder.error(
          createBadRequestError("Too many attempts. Please request a new OTP."),
        );
      }

      if (otpEntity.otp !== otp) {
        const updated = otpEntity.incrementAttempts();
        await this.otpRepo.save(updated);
        return ResponseBuilder.error(
          createBadRequestError("Invalid OTP"),
        );
      }

      // Mark OTP as verified
      const verified = otpEntity.markVerified();
      await this.otpRepo.markVerified(verified);

      // Update user email verification status
      const user = await this.userRepo.findById(otpEntity.userId);
      if (user) {
        await this.userRepo.save(
          user.update({ is_email_verified: true, status: "active" as any } as any),
        );
      }

      // Emit event
      await this.authPublisher.emailVerified(otpEntity.userId, email);

      this.logger.info("Email verified successfully", {
        userId: otpEntity.userId,
      });

      return ResponseBuilder.success(
        null,
        "Email verified successfully",
      );
    } catch (error) {
      this.logger.error("Verify email failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to verify email");
    }
  }
}
