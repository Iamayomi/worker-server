import { Injectable } from "@nestjs/common";
import { UserStatus, AccountType, AuthProvider } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { GoogleOauthService } from "@/infrastructure/google-oauth/google-oauth.service";
import {
  ResponseBuilder,
  createBadRequestError,
  createUnauthenticatedError,
} from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { GoogleAuthDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, GoogleAuthData } from "../interface/auth.interface";

/**
 * GoogleAuthUseCase
 * Authenticates existing users via Google OAuth token
 * Verifies Google ID token server-side, generates JWT tokens and session
 * Users must register via email/password flow first
 */
@Injectable()
export class GoogleAuthUseCase {
  private readonly logger = new StructuredLogger(GoogleAuthUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly googleOauthService: GoogleOauthService,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    data: GoogleAuthDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<GoogleAuthData>> {
    try {
      // Verify the Google ID token server-side instead of trusting client data
      const ticketPayload = await this.googleOauthService.verifyIdToken(
        data.id_token,
      );

      if (!ticketPayload || !ticketPayload.email) {
        return ResponseBuilder.error(
          createBadRequestError("Invalid Google token"),
        );
      }

      const email = ticketPayload.email;
      const emailVerified = ticketPayload.email_verified || false;

      const ip_address = payload?.ip_address;
      const device_info = payload?.device_info;

      const user = await this.userRepo.findByEmail(email);

      if (!user) {
        return ResponseBuilder.error(
          createBadRequestError(
            "No account found with this email. Please register first.",
          ),
        );
      }

      const loginAllowed =
        user.status === UserStatus.ACTIVE ||
        user.status === UserStatus.INVITED ||
        (user.status === UserStatus.PENDING_VERIFICATION && emailVerified);

      if (!loginAllowed) {
        return ResponseBuilder.error(
          createUnauthenticatedError(
            user.status === UserStatus.PENDING_VERIFICATION
              ? "Please verify your email address before signing in."
              : `Account is ${user.status}. Please contact support.`,
          ),
        );
      }

      if (!user.email_verified && emailVerified) {
        await this.userRepo.save(
          user.update({
            email_verified: true,
            status: UserStatus.ACTIVE,
          }),
        );
      }

      const profileComplete = await this.isProfileComplete(user);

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
        access_jti: tokens.access_jti,
        refresh_jti: tokens.refresh_jti,
      });

      // Detect new device
      const currentDeviceInfo = device_info || "google-oauth";
      const knownDevice = await this.sessionService.isKnownDevice(
        user.id,
        currentDeviceInfo,
      );
      const isNewDevice = !knownDevice;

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
        profileComplete,
      });

      // Phase 3: track talent recency for "recently active" search ordering.
      if (user.account_type === AccountType.TALENT) {
        void this.talentProfileRepo
          .findByUserId(user.id)
          .then(profile => {
            if (profile) {
              return this.talentProfileRepo.save(
                profile.update({ last_active_at: new Date() }),
              );
            }
          })
          .catch(error => {
            this.logger.error("Failed to update talent last_active_at", error);
          });
      }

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
          profile_complete: profileComplete,
        },
        "Google authentication successful",
      );
    } catch (error) {
      this.logger.error("Google auth failed", error);
      return ResponseBuilder.internalError("Google authentication failed");
    }
  }

  private async isProfileComplete(user: {
    id: string;
    account_type: AccountType;
  }): Promise<boolean> {
    if (user.account_type === AccountType.CLIENT) {
      const profile = await this.clientProfileRepo.findByUserId(user.id);
      return profile !== null && profile.company_name.trim().length > 0;
    }
    if (user.account_type === AccountType.TALENT) {
      const profile = await this.talentProfileRepo.findByUserId(user.id);
      return (
        profile !== null && (profile.professional_title?.trim().length ?? 0) > 0
      );
    }
    return true;
  }
}
