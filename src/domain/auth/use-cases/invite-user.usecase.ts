import { Inject, Injectable } from "@nestjs/common";
import {
  OtpType,
  UserRole,
  AccountType,
  UserStatus,
  RegistrationStatus,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import {
  USER_REPOSITORY,
  OTP_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { InviteUserDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { InviteUserData } from "../interface/auth.interface";

export interface InviteUserMetadata {
  invited_by: string;
  ip_address?: string;
  device_info?: string;
}

const VALID_INVITATIONS: Record<string, UserRole[]> = {
  [UserRole.TALENT]: [UserRole.USER, UserRole.TALENT],
  [UserRole.CLIENT_OWNER]: [
    UserRole.USER,
    UserRole.TALENT,
    UserRole.CLIENT_ADMIN,
    UserRole.CLIENT_RECRUITER,
  ],
  [UserRole.CLIENT_ADMIN]: [
    UserRole.USER,
    UserRole.TALENT,
    UserRole.CLIENT_RECRUITER,
  ],
  [UserRole.PARTNER_OWNER]: [
    UserRole.USER,
    UserRole.TALENT,
    UserRole.PARTNER_ADMIN,
    UserRole.PARTNER_MEMBER,
  ],
  [UserRole.PARTNER_ADMIN]: [
    UserRole.USER,
    UserRole.TALENT,
    UserRole.PARTNER_MEMBER,
  ],
  [UserRole.SUPER_ADMIN]: [
    UserRole.USER,
    UserRole.TALENT,
    UserRole.CLIENT_OWNER,
    UserRole.CLIENT_ADMIN,
    UserRole.CLIENT_RECRUITER,
    UserRole.PARTNER_OWNER,
    UserRole.PARTNER_ADMIN,
    UserRole.PARTNER_MEMBER,
    UserRole.SUPPORT,
    UserRole.MODERATOR,
  ],
};

@Injectable()
export class InviteUserUseCase {
  private readonly logger = new StructuredLogger(InviteUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    data: InviteUserDto,
    payload: InviteUserMetadata,
  ): Promise<IApiResponse<InviteUserData>> {
    try {
      const { email, account_type, role } = data;
      const { invited_by } = payload;

      // Get inviter to validate role hierarchy
      const inviter = await this.userRepo.findByIdDomain(invited_by);
      if (!inviter) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "id", "Inviter not found"),
        );
      }

      // Validate role hierarchy
      const inviterRoles = inviter.roles || [];
      const allowedRoles = inviterRoles.flatMap(
        role => VALID_INVITATIONS[role] || [],
      );
      if (!allowedRoles.includes(role)) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "role",
            "You cannot invite users with this role",
          ),
        );
      }

      // Validate account type matches role
      if (
        (account_type === AccountType.CLIENT && !role.startsWith("CLIENT")) ||
        (account_type === AccountType.PARTNER && !role.startsWith("PARTNER"))
      ) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "account_type",
            "Account type does not match role",
          ),
        );
      }

      // Check if user already exists
      const existingUser = await this.userRepo.findByEmail(email);
      if (existingUser) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "Email already registered"),
        );
      }

      // Create user with INVITED status
      const userEntity = await this.userRepo.create({
        email,
        account_type,
        roles: [role],
        invited_by,
        status: UserStatus.PENDING_VERIFICATION,
        registration_step: 1,
        registration_status: RegistrationStatus.IN_PROGRESS,
        email_verified: false,
        phone_verified: false,
      });
      const user = this.userRepo.toDomain(userEntity);

      // Set invited_at
      const updatedUser = await this.userRepo.save(
        user.update({ invited_at: new Date() }),
      );

      // Increment inviter's total_invited counter
      await this.userRepo.save(
        inviter.update({ total_invited: inviter.total_invited + 1 }),
      );

      // Generate invitation OTP
      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        OtpType.INVITATION,
      );
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      const otpEntity = Otp.create({
        reference,
        otp: code,
        userId: user.id,
        email,
        type: OtpType.INVITATION,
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

      // Emit events
      await this.authPublisher.userRegistered(
        user.id,
        email,
        account_type,
        undefined,
        payload.ip_address,
      );
      await this.authPublisher.otpGenerated(
        user.id,
        email,
        OtpType.INVITATION,
        reference,
      );

      this.logger.info("User invited successfully", {
        userId: user.id,
        email: user.email,
        invitedBy: invited_by,
        role,
        account_type,
        ip_address: payload.ip_address,
      });

      return ResponseBuilder.success(
        {
          user: updatedUser.toJSON(),
          otp_reference: reference,
        },
        "Invitation sent successfully",
        201,
      );
    } catch (error) {
      this.logger.error("Invitation failed", error);
      return ResponseBuilder.internalError("Invitation failed");
    }
  }
}
