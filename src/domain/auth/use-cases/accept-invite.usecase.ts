import { Injectable } from "@nestjs/common";
import { OtpType, UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { AcceptInviteDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, AcceptInviteData } from "../interface/auth.interface";

/**
 * AcceptInviteUseCase
 * Accepts invitation, creates user account with temporary password
 * Validates invitation token, sets password hash, activates user, generates JWT tokens and session
 */
@Injectable()
export class AcceptInviteUseCase {
  private readonly logger = new StructuredLogger(AcceptInviteUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly otpRepo: OtpRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly authPublisher: AuthEventPublisher,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
  ) {}

  async execute(
    data: AcceptInviteDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<AcceptInviteData>> {
    try {
      const { token, email, password } = data;

      // Find and validate OTP
      const otp = await this.otpRepo.findByReference(token);
      if (!otp) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "OTP",
            "reference",
            "Invalid invitation token",
          ),
        );
      }

      if (otp.type !== OtpType.INVITATION) {
        return ResponseBuilder.error(
          createAlreadyExistsError("OTP", "type", "Invalid invitation token"),
        );
      }

      if (otp.email !== email) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "OTP",
            "email",
            "Email does not match invitation",
          ),
        );
      }

      if (otp.isExpired()) {
        return ResponseBuilder.error(
          createAlreadyExistsError("OTP", "expired", "Invitation has expired"),
        );
      }

      // Find user
      const user = await this.userRepo.findByEmail(email);
      if (!user) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "User not found"),
        );
      }

      if (user.status !== UserStatus.INVITED) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "status",
            "This invitation has already been accepted",
          ),
        );
      }

      // Hash password and update user
      const passwordHash = await this.passwordUtils.hash(password);
      const updatedUser = user.update({
        password_hash: passwordHash,
        status: UserStatus.ACTIVE,
        email_verified: true,
        terms_accepted: data.termsAccepted,
      });

      const savedUser = await this.userRepo.save(updatedUser);

      // Delete OTP
      await this.otpRepo.delete(otp.id);

      // Generate tokens
      const tokens = await this.jwtService.generateTokens({
        id: savedUser.id,
        email: savedUser.email,
        accountType: savedUser.account_type,
        roles: savedUser.roles,
      });

      // Create session
      const session = await this.sessionService.createSession({
        user_id: savedUser.id,
        device_info: payload?.device_info || "",
        ip_address: payload?.ip_address || "",
        refresh_token: tokens.refresh_token,
        access_jti: tokens.access_jti,
        refresh_jti: tokens.refresh_jti,
      });

      // Emit events
      await this.authPublisher.userRegistered(
        savedUser.id,
        email,
        savedUser.account_type,
        undefined,
        payload?.ip_address,
      );

      this.logger.info("Invitation accepted successfully", {
        userId: savedUser.id,
        email: savedUser.email,
        ip_address: payload?.ip_address,
      });

      return ResponseBuilder.success(
        {
          user: savedUser.toJSON(),
          tokens,
          session_id: session.session_id,
        },
        "Invitation accepted successfully",
        200,
      );
    } catch (error) {
      this.logger.error("Accept invitation failed", error);
      return ResponseBuilder.internalError("Accept invitation failed");
    }
  }
}
