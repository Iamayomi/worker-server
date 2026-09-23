import { Injectable } from "@nestjs/common";
import {
  OtpType,
  AccountType,
  UserStatus,
  UserRole,
  AuthProvider,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import {
  ResponseBuilder,
  createAlreadyExistsError,
  createBadRequestError,
} from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { ApplyReferralUseCase } from "@/domain/referral/use-cases/apply-referral.usecase";
import { GoogleOauthService } from "@/infrastructure/google-oauth/google-oauth.service";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { RegisterTalentDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, RegisterTalentData } from "../interface/auth.interface";

/**
 * RegisterTalentUseCase
 * Registers a new talent account with a single-page registration flow
 * Creates the user, creates the talent profile, and sends an email verification OTP
 */
@Injectable()
export class RegisterTalentUseCase {
  private readonly logger = new StructuredLogger(RegisterTalentUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly passwordUtils: PasswordUtils,
    private readonly authPublisher: AuthEventPublisher,
    private readonly applyReferralUseCase: ApplyReferralUseCase,
    private readonly googleOauthService: GoogleOauthService,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
  ) {}

  async execute(
    dto: RegisterTalentDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<RegisterTalentData>> {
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
        account_type: AccountType.TALENT,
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

      await this.talentProfileRepo.create({
        user_id: user.id,
        first_name: dto.firstName,
        last_name: dto.lastName,
        country: dto.country,
        state_of_residence: dto.stateOfResidence,
        gender: dto.gender,
        phone: dto.phone,
        professional_title: dto.professionalTitle,
        years_of_experience: dto.yearsOfExperience,
        employment_type: dto.employmentType,
        work_preference: dto.workPreference,
        skills: dto.skills,
        resume_url: dto.resumeUrl,
        portfolio_url: dto.portfolioUrl,
        linkedin_url: dto.linkedinUrl,
      });

      await this.applyReferralUseCase.execute({
        referralCode: dto.referralCode,
        referredUserId: user.id,
        referredEmail: email,
      });

      await this.authPublisher.userRegistered(
        user.id,
        email,
        AccountType.TALENT,
        `${dto.firstName} ${dto.lastName}`,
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

        this.logger.info("Talent registered successfully", {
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
      this.logger.error("Talent registration failed", error);
      return ResponseBuilder.internalError("Failed to register account");
    }
  }

  private async authenticateGoogleUser(
    user: ReturnType<UserRepository["toDomain"]>,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<RegisterTalentData>> {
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

    this.logger.info("Talent registered via Google successfully", {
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
