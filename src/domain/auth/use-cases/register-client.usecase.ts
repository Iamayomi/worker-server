import { Inject, Injectable } from "@nestjs/common";
import { OtpType, UserRole, UserStatus, AccountType, RegistrationStatus, EmailTemplateName } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import {
  USER_REPOSITORY,
  OTP_REPOSITORY,
  CLIENT_PROFILE_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { QueueService } from "@/infrastructure/queue/queue.service";
import { RegisterClientDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuthMetadata } from "../interface/auth.interface";
import { RegisterClientData } from "../interface/auth.interface";

@Injectable()
export class RegisterClientUseCase {
  private readonly logger = new StructuredLogger(RegisterClientUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: OtpRepository,
    @Inject(CLIENT_PROFILE_REPOSITORY)
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly otpUtil: OtpUtil,
    private readonly authPublisher: AuthEventPublisher,
    private readonly queueService: QueueService,
  ) {}

  async execute(
    data: RegisterClientDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<RegisterClientData>> {
    try {
      const { email, password, contactFirstName, contactLastName, phone, country } = data;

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
        roles: [UserRole.CLIENT_OWNER],
        status: UserStatus.PENDING_VERIFICATION,
        registration_step: 1,
        registration_status: RegistrationStatus.IN_PROGRESS,
        email_verified: false,
        phone_verified: false,
      });
      const user = this.userRepo.toDomain(userEntity);

      const entity = await this.clientProfileRepo.create({
        user_id: user.id,
        company_name: "",
        contact_first_name: contactFirstName,
        contact_last_name: contactLastName,
        phone,
        country,
      });
      const clientProfile = this.clientProfileRepo.toDomain(entity);

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        OtpType.EMAIL_VERIFICATION,
      );
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        userId: user.id,
        email,
        type: OtpType.EMAIL_VERIFICATION,
        expiresAt,
      });
      const otpProps = otpEntity.snapshot();
      await this.otpRepo.create({
        reference: otpProps.reference,
        otp: otpProps.otp,
        userId: otpProps.userId,
        email: otpProps.email,
        type: otpProps.type,
        status: otpProps.status,
        attempts: otpProps.attempts,
        maxAttempts: otpProps.maxAttempts,
        expiresAt: otpProps.expiresAt,
      });

      await this.queueService.addEmailJob({
        to: email,
        template: EmailTemplateName.EMAIL_VERIFICATION,
        templateData: { code, name: contactFirstName },
      });

      await this.authPublisher.userRegistered(user.id, email, AccountType.CLIENT, contactFirstName);
      await this.authPublisher.otpGenerated(
        user.id,
        email,
        OtpType.EMAIL_VERIFICATION,
        reference,
      );

      this.logger.info("Client registered successfully", {
        userId: user.id,
        email: user.email,
      });

      return ResponseBuilder.success(
        {
          registrationId: reference,
          nextStep: 2,
        },
        "Registration successful. Please verify your email.",
        201,
      );
    } catch (error) {
      this.logger.error("Client registration failed", error);
      return ResponseBuilder.internalError("Registration failed");
    }
  }
}
