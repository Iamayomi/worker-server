import { Inject, Injectable } from "@nestjs/common";
import { OtpType, UserRole, UserStatus, AccountType, RegistrationStatus, EmailTemplateName } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { PartnerProfileRepository } from "@/infrastructure/database/partner-profile/partner-profile.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { JwtGenerationService } from "@/infrastructure/auth/jwt/jwt-generation.service";
import { SessionService } from "@/infrastructure/auth/session/session.service";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import {
  USER_REPOSITORY,
  OTP_REPOSITORY,
  PARTNER_PROFILE_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { RegisterPartnerDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata, RegisterPartnerData } from "../interface/auth.interface";

@Injectable()
export class RegisterPartnerUseCase {
  private readonly logger = new StructuredLogger(RegisterPartnerUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: OtpRepository,
    @Inject(PARTNER_PROFILE_REPOSITORY)
    private readonly partnerProfileRepo: PartnerProfileRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly otpUtil: OtpUtil,
    private readonly jwtService: JwtGenerationService,
    private readonly sessionService: SessionService,
    private readonly authPublisher: AuthEventPublisher,
    private readonly queueService: QueueService,
  ) {}

  async execute(
    data: RegisterPartnerDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<RegisterPartnerData>> {
    try {
      const { email, password, organizationName, contactFirstName, contactLastName, phone, country, partnerType, website } = data;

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
        account_type: AccountType.PARTNER,
        roles: [UserRole.PARTNER_OWNER],
        status: UserStatus.ACTIVE,
        registration_step: 1,
        registration_status: RegistrationStatus.COMPLETED,
        email_verified: true,
        phone_verified: false,
      });
      const user = this.userRepo.toDomain(userEntity);

      const entity = await this.partnerProfileRepo.create({
        user_id: user.id,
        organization_name: organizationName,
        contact_first_name: contactFirstName,
        contact_last_name: contactLastName,
        phone,
        country,
        partner_type: partnerType,
        website,
      });
      const partnerProfile = this.partnerProfileRepo.toDomain(entity);

      const tokens = await this.jwtService.generateTokens({
        id: user.id,
        email: user.email,
        accountType: user.account_type,
        roles: user.roles,
      });

      const session = await this.sessionService.createSession({
        user_id: user.id,
        device_info: payload?.device_info || "",
        ip_address: payload?.ip_address || "",
        refresh_token: tokens.refresh_token,
      });

      await this.sessionService.mapTokenToSession(
        session.session_id,
        tokens.access_jti,
        tokens.expires_in,
      );

      await this.authPublisher.userRegistered(user.id, email, AccountType.PARTNER, contactFirstName);

      this.logger.info("Partner registered successfully", {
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
        },
        "Partner registration successful",
        201,
      );
    } catch (error) {
      this.logger.error("Partner registration failed", error);
      return ResponseBuilder.internalError("Registration failed");
    }
  }
}
