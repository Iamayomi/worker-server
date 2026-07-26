import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import { UserRole } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { GoogleAuthDto } from "@/presentation/auth/dto";
import { EnvironmentConfig } from "@/config";

export interface GoogleAuthMetadata {
  ip_address?: string;
  device_info?: string;
}

@Injectable()
export class GoogleAuthUseCase {
  private readonly logger = new StructuredLogger(GoogleAuthUseCase.name);
  private readonly googleClient: OAuth2Client;
  private readonly googleClientId: string;

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    this.googleClientId = this.configService.get("google.client_id", { infer: true }) || "";
    this.googleClient = new OAuth2Client(this.googleClientId);
  }

  async execute(input: GoogleAuthDto, metadata?: GoogleAuthMetadata) {
    try {
      // Verify the Google ID token server-side instead of trusting client data
      const ticket = await this.googleClient.verifyIdToken({
        idToken: input.id_token,
        audience: this.googleClientId,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new UnauthorizedException("Invalid Google token");
      }

      const providerId = payload.sub;
      const email = payload.email;
      const name = payload.name || "";
      const picture = payload.picture || "";
      const emailVerified = payload.email_verified || false;

      if (!email) {
        throw new UnauthorizedException("Google token missing email");
      }

      const ip_address = metadata?.ip_address;
      const device_info = metadata?.device_info;

      let user = await this.userRepo.findByEmail(email);
      let isNewUser = false;

      if (user) {
        if (user.provider !== "google" && user.provider !== null) {
          return ResponseBuilder.error(
            createInternalError(
              "This email is already registered with password. Please login with email and password.",
            ),
          );
        }
        if (!user.is_email_verified && emailVerified) {
          await this.userRepo.save(
            user.update({
              is_email_verified: true,
              status: "active" as any,
            } as any),
          );
        }
      } else {
        isNewUser = true;
        user = await this.userRepo.create(
          {
            email,
            full_name: name,
            avatar_url: picture,
            provider: "google",
            provider_id: providerId,
            roles: [UserRole.USER],
          },
          undefined,
        );

        if (emailVerified) {
          await this.userRepo.save(
            user.update({
              is_email_verified: true,
              status: "active" as any,
            } as any),
          );
        }
      }

      const tokens = await this.jwtService.generateTokens({
        id: user.id!,
        email: user.email,
        roles: user.roles as string[],
        fullName: user.full_name,
        username: user.username,
      });

      const session = await this.sessionService.createSession({
        user_id: user.id!,
        device_info: device_info || "google-oauth",
        ip_address: ip_address || "unknown",
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      if (isNewUser) {
        await this.authPublisher.userRegistered(user.id!, user.email, user.full_name);
      }
      await this.authPublisher.userLogin(user.id!, user.email, "google", ip_address);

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
      this.logger.error(
        "Google auth failed",
        error instanceof Error ? error : new Error(String(error)),
      );

      if (error instanceof UnauthorizedException) {
        throw error;
      }

      return ResponseBuilder.internalError("Google authentication failed");
    }
  }
}
