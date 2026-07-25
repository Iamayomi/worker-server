import { Inject, Injectable } from "@nestjs/common";
import { OtpType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { IOtpRepository } from "@/domain/otp/interface/otp.repository.interface";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder } from "@/common/responses";
import { USER_REPOSITORY, OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { ForgotPasswordDto } from "@/presentation/auth/dto";

@Injectable()
export class ForgotPasswordUseCase {
  private readonly logger = new StructuredLogger(ForgotPasswordUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: IOtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(dto: ForgotPasswordDto) {
    try {
      const { email } = dto;
      const user = await this.userRepo.findByEmail(email);

      // Always return success to prevent email enumeration
      if (!user) {
        return ResponseBuilder.success(
          null,
          "If the email exists, a password reset OTP has been sent",
        );
      }

      // Invalidate existing pending password reset OTPs
      await this.otpRepo.invalidatePendingOtps(
        user.id!,
        OtpType.PASSWORD_RESET,
      );

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(email, "PASSWORD_RESET");
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        userId: user.id!,
        email,
        type: OtpType.PASSWORD_RESET,
        expiresAt,
      });

      await this.otpRepo.create(otpEntity);

      // Emit event
      await this.authPublisher.otpGenerated(user.id!, email, OtpType.PASSWORD_RESET, reference);

      this.logger.info("Password reset OTP generated", {
        userId: user.id,
        email,
      });

      return ResponseBuilder.success(
        { reference },
        "If the email exists, a password reset OTP has been sent",
      );
    } catch (error) {
      this.logger.error("Forgot password failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to process request");
    }
  }
}
