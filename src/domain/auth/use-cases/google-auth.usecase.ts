import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import {
  UserRole,
  AccountType,
  UserStatus,
  AuthProvider,
  VerificationStatus,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { ApplyReferralUseCase } from "@/domain/referral/use-cases/apply-referral.usecase";
import { GoogleAuthDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, GoogleAuthData } from "../interface/auth.interface";
import { EnvironmentConfig } from "@/config";
import { BusinessEmailUtil } from "@/common/utils/business-email.utils";

/**
 * GoogleAuthUseCase
 * Authenticates or creates user via Google OAuth token
 * Verifies Google ID token server-side, creates user if new, generates JWT tokens and session
 * For new users, seeds a partial profile with the Google-provided name and marks the
 * profile as incomplete so the client can finish it via the complete-profile flow.
 */
@Injectable()
export class GoogleAuthUseCase {
  private readonly logger = new StructuredLogger(GoogleAuthUseCase.name);
  private readonly googleClient: OAuth2Client;
  private readonly googleClientId: string;

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
    private readonly applyReferralUseCase: ApplyReferralUseCase,
    private readonly businessEmailUtil: BusinessEmailUtil,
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
      const givenName = ticketPayload.given_name || "";
      const familyName = ticketPayload.family_name || "";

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
        const accountType =
          data.account_type === AccountType.CLIENT
            ? AccountType.CLIENT
            : AccountType.TALENT;
        const roles =
          accountType === AccountType.CLIENT
            ? [UserRole.USER]
            : [UserRole.USER, UserRole.TALENT];
        const userEntity = await this.userRepo.create({
          email,
          account_type: accountType,
          roles,
          status: UserStatus.PENDING_VERIFICATION,
          email_verified: false,
          phone_verified: false,
          terms_accepted: data.terms_accepted ?? false,
          referral_code: await this.userRepo.generateUniqueReferralCode(),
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

        await this.seedProfile(
          user.id,
          user.account_type,
          { givenName, familyName },
          user.email,
        );

        await this.applyReferralUseCase.execute({
          referralCode: data.referral_code,
          referredUserId: user.id,
          referredEmail: email,
        });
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
        profileComplete,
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
          is_new_user: isNewUser,
          profile_complete: profileComplete,
        },
        "Google authentication successful",
      );
    } catch (error) {
      this.logger.error("Google auth failed", error);
      return ResponseBuilder.internalError("Google authentication failed");
    }
  }

  private async seedProfile(
    userId: string,
    accountType: AccountType,
    names: { givenName: string; familyName: string },
    email: string,
  ): Promise<void> {
    if (accountType === AccountType.CLIENT) {
      await this.clientProfileRepo.create({
        user_id: userId,
        company_name: "",
        contact_first_name: names.givenName,
        contact_last_name: names.familyName || names.givenName,
        verification_status: this.businessEmailUtil.isBusinessEmail(email)
          ? VerificationStatus.VERIFIED
          : VerificationStatus.PENDING,
      });
      return;
    }
    await this.talentProfileRepo.create({
      user_id: userId,
      first_name: names.givenName,
      last_name: names.familyName || names.givenName,
    });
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
