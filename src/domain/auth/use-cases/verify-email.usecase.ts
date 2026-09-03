import { Injectable } from "@nestjs/common";
import { OtpType, OtpStatus, UserStatus, AuthProvider } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { OtpUtil } from "@/common/utils/otp.util";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { VerifyEmailDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, VerifyEmailData } from "../interface/auth.interface";

/**
 * VerifyEmailUseCase
 * Verifies user email using OTP code, marks email as verified
 * Validates OTP reference/code/email match, updates user status to active
 */
@Injectable()
export class VerifyEmailUseCase {
  private readonly logger = new StructuredLogger(VerifyEmailUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    payload: VerifyEmailDto,
    metadata?: AuthMetadata,
  ): Promise<IApiResponse<VerifyEmailData>> {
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

      if (!(await this.otpUtil.verifyOtp(otp, otpEntity.code))) {
        const updated = otpEntity.incrementAttempts();
        await this.otpRepo.save(updated);
        return ResponseBuilder.error(createBadRequestError("Invalid OTP"));
      }

      // Mark OTP as verified
      const verified = otpEntity.markVerified();
      await this.otpRepo.markVerified(verified);

      // Update user email verification status
      const user = await this.userRepo.findByIdDomain(otpEntity.userId);
      if (!user) {
        return ResponseBuilder.error(createBadRequestError("User not found"));
      }

      await this.userRepo.save(
        user.update({
          email_verified: true,
          status: UserStatus.ACTIVE,
        }),
      );

      // Generate tokens and create session (sign the user in)
      const tokens = await this.jwtService.generateTokens({
        id: user.id,
        email: user.email,
        accountType: user.account_type,
        roles: user.roles,
      });

      const deviceInfo = metadata?.device_info || "email-verification";
      const ipAddress = metadata?.ip_address || "";

      const knownDevice = await this.sessionService.isKnownDevice(
        user.id,
        deviceInfo,
      );
      const isNewDevice = !knownDevice;

      const session = await this.sessionService.createSession({
        user_id: user.id,
        device_info: deviceInfo,
        ip_address: ipAddress,
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      await this.authPublisher.userLogin(
        user.id,
        email,
        AuthProvider.EMAIL,
        ipAddress,
        deviceInfo,
        isNewDevice,
      );

      this.logger.info("Email verified and user signed in", {
        userId: user.id,
      });

      return ResponseBuilder.success(
        {
          user: user.toJSON(),
          tokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expires_in: tokens.expires_in,
            token_type: tokens.token_type,
          },
          session_id: session.session_id,
        },
        "Email verified successfully",
      );
    } catch (error) {
      this.logger.error("Verify email failed", error);
      return ResponseBuilder.internalError("Failed to verify email");
    }
  }
}
