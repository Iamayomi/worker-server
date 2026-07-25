import { Inject, Injectable } from "@nestjs/common";
import { UserRole } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "@/domain/user/interface/user.repository.interface";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { GoogleAuthDto } from "@/presentation/auth/dto";

export interface GoogleAuthMetadata {
  ip_address?: string;
  device_info?: string;
}

@Injectable()
export class GoogleAuthUseCase {
  private readonly logger = new StructuredLogger(GoogleAuthUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(input: GoogleAuthDto, metadata?: GoogleAuthMetadata) {
    try {
      const { sub: providerId, email, name, picture, email_verified } = input;
      const ip_address = metadata?.ip_address;
      const device_info = metadata?.device_info;

      let user = await this.userRepo.findByEmail(email);
      let isNewUser = false;

      if (user) {
        // User exists — check if they registered with Google before
        if (user.provider !== "google" && user.provider !== null) {
          return ResponseBuilder.error(
            createInternalError(
              "This email is already registered with password. Please login with email and password.",
            ),
          );
        }
        // Update Google profile info if needed
        if (!user.is_email_verified && email_verified) {
          await this.userRepo.save(
            user.update({
              is_email_verified: true,
              status: "active" as any,
            } as any),
          );
        }
      } else {
        isNewUser = true;
        // Create new user from Google data
        user = await this.userRepo.create(
          {
            email,
            full_name: name,
            avatar_url: picture,
            provider: "google",
            provider_id: providerId,
            roles: [UserRole.USER],
          },
          undefined, // No password for Google users
        );

        // Mark email as verified since Google verifies it
        if (email_verified) {
          await this.userRepo.save(
            user.update({
              is_email_verified: true,
              status: "active" as any,
            } as any),
          );
        }
      }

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
        device_info: device_info || "google-oauth",
        ip_address: ip_address || "unknown",
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      // Emit events
      if (isNewUser) {
        await this.authPublisher.userRegistered(user.id!, user.email, user.full_name);
      }
      await this.authPublisher.userLogin(user.id!, user.email, "google", ip_address);

      this.logger.info("Google auth successful", {
        userId: user.id,
        email: user.email,
        isNewUser: !user.is_email_verified,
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
      return ResponseBuilder.internalError("Google authentication failed");
    }
  }
}
