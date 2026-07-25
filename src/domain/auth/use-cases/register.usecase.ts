import { Inject, Injectable } from "@nestjs/common";
import { OtpType, UserRole } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { IOtpRepository } from "@/domain/otp/interface/otp.repository.interface";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import {
  USER_REPOSITORY,
  OTP_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { RegisterDto } from "@/presentation/auth/dto";

export interface RegisterMetadata {
  ip_address?: string;
  device_info?: string;
}

@Injectable()
export class RegisterUseCase {
  private readonly logger = new StructuredLogger(RegisterUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: IOtpRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly otpUtil: OtpUtil,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(input: RegisterDto, metadata?: RegisterMetadata) {
    try {
      const {
        email,
        password,
        full_name,
        username,
        phone,
      } = input;

      const ip_address = metadata?.ip_address;
      const device_info = metadata?.device_info;

      const existingUser = await this.userRepo.findByEmail(email);
      if (existingUser) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "Email already registered"),
        );
      }

      if (username) {
        const existingUsername = await this.userRepo.existsByUsername(username);
        if (existingUsername) {
          return ResponseBuilder.error(
            createAlreadyExistsError("User", "username"),
          );
        }
      }

      const passwordHash = await this.passwordUtils.hash(password);

      const user = await this.userRepo.create(
        {
          email,
          full_name,
          username,
          phone,
          roles: [UserRole.USER],
        },
        passwordHash,
      );

      // Generate email verification OTP
      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        "EMAIL_VERIFICATION",
      );
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        userId: user.id!,
        email,
        type: OtpType.EMAIL_VERIFICATION,
        expiresAt,
      });
      await this.otpRepo.create(otpEntity);

      // Generate tokens
      const tokens = await this.jwtService.generateTokens({
        id: user.id!,
        email: user.email,
        roles: user.roles as string[],
        fullName: user.full_name,
        username: user.username,
      });

      // Create session
      const session = await this.sessionService.createSession({
        user_id: user.id!,
        device_info: device_info || "unknown",
        ip_address: ip_address || "unknown",
        refresh_token: tokens.refresh_token,
      });

      // Map access token JTI to session
      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      // Emit events
      await this.authPublisher.userRegistered(user.id!, email, full_name);
      await this.authPublisher.otpGenerated(
        user.id!,
        email,
        OtpType.EMAIL_VERIFICATION,
        reference,
      );

      this.logger.info("User registered successfully", {
        userId: user.id,
        email: user.email,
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
          otp_reference: reference,
        },
        "Registration successful. Please verify your email.",
        201,
      );
    } catch (error) {
      this.logger.error(
        "Registration failed",
        error instanceof Error ? error : new Error(String(error)),
      );
      return ResponseBuilder.internalError("Registration failed");
    }
  }
}
