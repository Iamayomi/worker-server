import { Inject, Injectable } from "@nestjs/common";
import { OtpType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { IOtpRepository } from "@/domain/otp/interface/otp.repository.interface";
import { PasswordUtils } from "@/common/utils/password.utils";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import {
  ResponseBuilder,
  createBadRequestError,
} from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { ResetPasswordDto } from "@/presentation/auth/dto";

@Injectable()
export class ResetPasswordUseCase {
  private readonly logger = new StructuredLogger(ResetPasswordUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: IOtpRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(input: ResetPasswordDto) {
    try {
      const { reference, otp, email, new_password } = input;

      const otpEntity = await this.otpRepo.findByReference(reference);
      if (!otpEntity) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid or expired reset link"),
        );
      }

      if (otpEntity.email !== email || otpEntity.type !== OtpType.PASSWORD_RESET) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid reset request"),
        );
      }

      if (otpEntity.status !== "pending") {
        return ResponseBuilder.error(
          createBadRequestError("Reset link has already been used"),
        );
      }

      if (otpEntity.isExpired()) {
        await this.otpRepo.markExpired(otpEntity);
        return ResponseBuilder.error(
          createBadRequestError("Reset link has expired"),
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

      // Update password
      const user = await this.userRepo.findById(otpEntity.userId);
      if (!user) {
        return ResponseBuilder.error(
          createBadRequestError("User not found"),
        );
      }

      const passwordHash = await this.passwordUtils.hash(new_password);
      await this.userRepo.save(
        user.update({ password_hash: passwordHash } as any),
      );

      // Invalidate all user sessions
      await this.sessionService.invalidateAllUserSessions(user.id!);

      // Emit event
      await this.authPublisher.passwordReset(user.id!, email);

      this.logger.info("Password reset successfully", { userId: user.id });

      return ResponseBuilder.success(
        null,
        "Password reset successfully. Please login with your new password.",
      );
    } catch (error) {
      this.logger.error("Reset password failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to reset password");
    }
  }
}
