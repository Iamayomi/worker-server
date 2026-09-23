import { Injectable } from "@nestjs/common";
import {
  OtpType,
  AccountType,
  UserStatus,
  UserRole,
  VerificationStatus,
  AuthProvider,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { BusinessEmailUtil } from "@/common/utils/business-email.utils";
import { Otp } from "@/domain/otp/entities/otp.entity";
import {
  ResponseBuilder,
  createAlreadyExistsError,
  createBadRequestError,
} from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { ApplyReferralUseCase } from "@/domain/referral/use-cases/apply-referral.usecase";
import { ActivateTrialUseCase } from "@/domain/subscription/use-cases/activate-trial.usecase";
import { GoogleOauthService } from "@/infrastructure/google-oauth/google-oauth.service";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { RegisterClientDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, RegisterClientData } from "../interface/auth.interface";

/**
 * RegisterClientUseCase
 * Registers a new client account with a single-page registration flow
 * Creates the user, creates the client profile, and sends an email verification OTP
 */
@Injectable()
export class RegisterClientUseCase {
  private readonly logger = new StructuredLogger(RegisterClientUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly passwordUtils: PasswordUtils,
    private readonly businessEmailUtil: BusinessEmailUtil,
    private readonly authPublisher: AuthEventPublisher,
    private readonly applyReferralUseCase: ApplyReferralUseCase,
    private readonly activateTrialUseCase: ActivateTrialUseCase,
    private readonly googleOauthService: GoogleOauthService,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
  ) {}

  async execute(
    dto: RegisterClientDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<RegisterClientData>> {
    try {
      const { email, password, googleIdToken } = dto;

      let googleVerified = false;
      if (googleIdToken) {
        const googlePayload =
          await this.googleOauthService.verifyIdToken(googleIdToken);
        if (
          !googlePayload?.email_verified ||
          googlePayload.email.toLowerCase() !== email.toLowerCase()
        ) {
          return ResponseBuilder.error(
            createBadRequestError(
              "Google account does not match the provided email.",
            ),
          );
        }
        googleVerified = true;
      }

      const existingUser = await this.userRepo.findByEmail(email);
      if (existingUser) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "Email already registered"),
        );
      }

      const passwordHash = await this.passwordUtils.hash(password);

      const userEntity = await this.userRepo.create({
        email,
        password_hash: passwordHash,
        account_type: AccountType.CLIENT,
        roles: [UserRole.USER],
        email_verified: googleVerified,
        phone_verified: false,
        status: googleVerified
          ? UserStatus.ACTIVE
          : UserStatus.PENDING_VERIFICATION,
        temp_password: false,
        terms_accepted: dto.termsAccepted,
        referral_code: await this.userRepo.generateUniqueReferralCode(),
      });
      const user = this.userRepo.toDomain(userEntity);

      await this.clientProfileRepo.create({
        user_id: user.id,
        company_name: dto.companyName,
        industry: dto.industry,
        company_size: dto.companySize,
        website: dto.website,
        country: dto.country,
        company_description: dto.companyDescription,
        logo_url: dto.logoUrl,
        contact_first_name: dto.contactFirstName,
        contact_last_name: dto.contactLastName,
        phone: dto.phone,
        verification_status: this.businessEmailUtil.isBusinessEmail(email)
          ? VerificationStatus.VERIFIED
          : VerificationStatus.PENDING,
      });

      await this.activateTrialUseCase.execute(user.id);

      await this.applyReferralUseCase.execute({
        referralCode: dto.referralCode,
        referredUserId: user.id,
        referredEmail: email,
      });

      await this.authPublisher.userRegistered(
        user.id,
        email,
        AccountType.CLIENT,
        `${dto.contactFirstName} ${dto.contactLastName}`,
        payload?.ip_address,
      );

      if (!googleVerified) {
        const code = this.otpUtil.generate6DigitOtp();
        const reference = this.otpUtil.generateOtpReference(
          email,
          OtpType.EMAIL_VERIFICATION,
        );
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const hashedCode = await this.otpUtil.hashOtp(code);

        const otpEntity = Otp.create({
          reference,
          code: hashedCode,
          user_id: user.id,
          email,
          type: OtpType.EMAIL_VERIFICATION,
          expires_at: expiresAt,
        });
        const otpProps = otpEntity.snapshot();
        await this.otpRepo.create({
          reference: otpProps.reference,
          code: otpProps.code,
          user_id: otpProps.user_id,
          email: otpProps.email,
          type: otpProps.type,
          status: otpProps.status,
          attempts: otpProps.attempts,
          max_attempts: otpProps.max_attempts,
          expires_at: otpProps.expires_at,
        });

        await this.authPublisher.otpGenerated(
          user.id,
          email,
          OtpType.EMAIL_VERIFICATION,
          reference,
        );

        this.logger.info("Client registered successfully", {
          userId: user.id,
          email,
          ip_address: payload?.ip_address,
        });

        return ResponseBuilder.success(
          {
            user: user.toJSON(),
            otp_reference: reference,
          },
          "Registration successful. Check your email for a verification code.",
          201,
        );
      }

      return await this.authenticateGoogleUser(user, payload);
    } catch (error) {
      this.logger.error("Client registration failed", error);
      return ResponseBuilder.internalError("Failed to register account");
    }
  }

  private async authenticateGoogleUser(
    user: ReturnType<UserRepository["toDomain"]>,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<RegisterClientData>> {
    const device_info = payload?.device_info || "google-oauth";
    const ip_address = payload?.ip_address || "unknown";

    const tokens = await this.jwtService.generateTokens({
      id: user.id,
      email: user.email,
      accountType: user.account_type,
      roles: user.roles,
    });

    const session = await this.sessionService.createSession({
      user_id: user.id,
      device_info,
      ip_address,
      refresh_token: tokens.refresh_token,
      access_jti: tokens.access_jti,
      refresh_jti: tokens.refresh_jti,
    });

    const knownDevice = await this.sessionService.isKnownDevice(
      user.id,
      device_info,
    );

    await this.authPublisher.userLogin(
      user.id,
      user.email,
      AuthProvider.GOOGLE,
      ip_address,
      device_info,
      !knownDevice,
    );

    this.logger.info("Client registered via Google successfully", {
      userId: user.id,
      email: user.email,
      ip_address,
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
        profile_complete: true,
      },
      "Account created successfully. You are now signed in.",
      201,
    );
  }
}
