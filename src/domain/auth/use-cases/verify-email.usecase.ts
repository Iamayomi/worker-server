import { Inject, Injectable } from "@nestjs/common";
import { OtpType, OtpStatus, UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { VerifyEmailDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class VerifyEmailUseCase {
  private readonly logger = new StructuredLogger(VerifyEmailUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: OtpRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(payload: VerifyEmailDto): Promise<IApiResponse<null>> {
    try {
      const { reference, otp, email } = payload;

      const otpEntity = await this.otpRepo.findByReference(reference);
      if (!otpEntity) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid or expired verification link"),
        );
      }

      if (
        otpEntity.email !== email ||
        otpEntity.type !== OtpType.EMAIL_VERIFICATION
      ) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid verification request"),
        );
      }

      if (otpEntity.status !== OtpStatus.PENDING) {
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
        return ResponseBuilder.error(createBadRequestError("Invalid OTP"));
      }

      // Mark OTP as verified
      const verified = otpEntity.markVerified();
      await this.otpRepo.markVerified(verified);

      // Update user email verification status
      const user = await this.userRepo.findByIdDomain(otpEntity.userId);
      if (user) {
        await this.userRepo.save(
          user.update({
            email_verified: true,
            status: UserStatus.ACTIVE,
          }),
        );
      }

      // Emit event
      await this.authPublisher.emailVerified(otpEntity.userId, email);

      this.logger.info("Email verified successfully", {
        userId: otpEntity.userId,
      });

      return ResponseBuilder.success(null, "Email verified successfully");
    } catch (error) {
      this.logger.error("Verify email failed", error);
      return ResponseBuilder.internalError("Failed to verify email");
    }
  }
}
