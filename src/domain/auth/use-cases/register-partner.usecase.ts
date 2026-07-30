import { Injectable } from "@nestjs/common";
import {
  OtpType,
  UserRole,
  UserStatus,
  AccountType,
  RegistrationStatus,
  EmailTemplateName,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { PartnerRepository } from "@/infrastructure/database/partner/partner.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { RegisterPartnerDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { RegisterPartnerData } from "../interface/auth.interface";

/**
 * RegisterPartnerUseCase
 * Registers a new partner user with email/password
 * Creates user, partner profile, generates email verification OTP, and queues verification email
 */
@Injectable()
export class RegisterPartnerUseCase {
  private readonly logger = new StructuredLogger(RegisterPartnerUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly otpRepo: OtpRepository,
    private readonly partnerRepo: PartnerRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly otpUtil: OtpUtil,
    private readonly authPublisher: AuthEventPublisher,
    private readonly queueService: QueueService,
  ) {}

  async execute(
    data: RegisterPartnerDto,
  ): Promise<IApiResponse<RegisterPartnerData>> {
    try {
      const {
        email,
        password,
        organizationName,
        contactFirstName,
        contactLastName,
        phone,
        country,
        partnerType,
        website,
      } = data;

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
        status: UserStatus.PENDING_VERIFICATION,
        registration_step: 1,
        registration_status: RegistrationStatus.IN_PROGRESS,
        email_verified: false,
        phone_verified: false,
      });
      const user = this.userRepo.toDomain(userEntity);

      await this.partnerRepo.create({
        user_id: user.id,
        organization_name: organizationName,
        contact_first_name: contactFirstName,
        contact_last_name: contactLastName,
        phone,
        country,
        partner_type: partnerType,
        website,
      });

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        OtpType.EMAIL_VERIFICATION,
      );
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        user_id: user.id,
        email,
        type: OtpType.EMAIL_VERIFICATION,
        expires_at: expiresAt,
      });
      const otpProps = otpEntity.snapshot();
      await this.otpRepo.create({
        reference: otpProps.reference,
        otp: otpProps.otp,
        userId: otpProps.user_id,
        email: otpProps.email,
        type: otpProps.type,
        status: otpProps.status,
        attempts: otpProps.attempts,
        maxAttempts: otpProps.max_attempts,
        expiresAt: otpProps.expires_at,
      });

      await this.queueService.addEmailJob({
        to: email,
        template: EmailTemplateName.EMAIL_VERIFICATION,
        templateData: { code, name: contactFirstName },
      });

      await this.authPublisher.userRegistered(
        user.id,
        email,
        AccountType.PARTNER,
        contactFirstName,
      );
      await this.authPublisher.otpGenerated(
        user.id,
        email,
        OtpType.EMAIL_VERIFICATION,
        reference,
      );

      this.logger.info("Partner registered successfully", {
        userId: user.id,
        email: user.email,
      });

      return ResponseBuilder.success(
        {
          registration_Id: reference,
          next_step: 2,
        },
        "Registration successful. Please verify your email.",
        201,
      );
    } catch (error) {
      this.logger.error("Partner registration failed", error);
      return ResponseBuilder.internalError("Registration failed");
    }
  }
}
