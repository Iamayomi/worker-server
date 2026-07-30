import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import {
  UserRole,
  AccountType,
  UserStatus,
  AuthProvider,
  RegistrationStatus,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { GoogleAuthDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, GoogleAuthData } from "../interface/auth.interface";
import { EnvironmentConfig } from "@/config";

/**
 * GoogleAuthUseCase
 * Authenticates or creates user via Google OAuth token
 * Verifies Google ID token server-side, creates user if new, generates JWT tokens and session
 */
@Injectable()
export class GoogleAuthUseCase {
  private readonly logger = new StructuredLogger(GoogleAuthUseCase.name);
  private readonly googleClient: OAuth2Client;
  private readonly googleClientId: string;

  constructor(
    private readonly userRepo: UserRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    this.googleClientId =
      this.configService.get("google.client_id", { infer: true }) || "";
    this.googleClient = new OAuth2Client(this.googleClientId);
  }

  async execute(
    data: GoogleAuthDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<GoogleAuthData>> {
    try {
      // Verify the Google ID token server-side instead of trusting client data
      const ticket = await this.googleClient.verifyIdToken({
        idToken: data.id_token,
        audience: this.googleClientId,
      });

      const ticketPayload = ticket.getPayload();
      if (!ticketPayload) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid Google token"),
        );
      }

      const email = ticketPayload.email;
      const emailVerified = ticketPayload.email_verified || false;

      if (!email) {
        return ResponseBuilder.error(
          createBadRequestError("Google token missing email"),
        );
      }

      const ip_address = payload?.ip_address;
      const device_info = payload?.device_info;

      let user = await this.userRepo.findByEmail(email);
      let isNewUser = false;

      if (user) {
        if (!user.email_verified && emailVerified) {
          await this.userRepo.save(
            user.update({
              email_verified: true,
              status: UserStatus.ACTIVE,
            }),
          );
        }
      } else {
        isNewUser = true;
        const userEntity = await this.userRepo.create({
          email,
          account_type: AccountType.TALENT,
          roles: [UserRole.USER, UserRole.TALENT],
          status: UserStatus.PENDING_VERIFICATION,
          registration_step: 1,
          registration_status: RegistrationStatus.IN_PROGRESS,
          email_verified: false,
          phone_verified: false,
        });
        user = this.userRepo.toDomain(userEntity);

        if (emailVerified) {
          await this.userRepo.save(
            user.update({
              email_verified: true,
              status: UserStatus.ACTIVE,
            }),
          );
        }
      }

      const tokens = await this.jwtService.generateTokens({
        id: user.id,
        email: user.email,
        accountType: user.account_type,
        roles: user.roles,
      });

      const session = await this.sessionService.createSession({
        user_id: user.id,
        device_info: device_info || "google-oauth",
        ip_address: ip_address || "unknown",
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      // Detect new device
      const currentDeviceInfo = device_info || "google-oauth";
      const knownDevice = await this.sessionService.isKnownDevice(
        user.id,
        currentDeviceInfo,
      );
      const isNewDevice = !knownDevice;

      if (isNewUser) {
        await this.authPublisher.userRegistered(
          user.id,
          user.email,
          user.account_type,
        );
      }
      await this.authPublisher.userLogin(
        user.id,
        user.email,
        AuthProvider.GOOGLE,
        ip_address,
        currentDeviceInfo,
        isNewDevice,
      );

      this.logger.info("Google auth successful", {
        userId: user.id,
        email: user.email,
        isNewUser,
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
        "Google authentication successful",
      );
    } catch (error) {
      this.logger.error("Google auth failed", error);
      return ResponseBuilder.internalError("Google authentication failed");
    }
  }
}
