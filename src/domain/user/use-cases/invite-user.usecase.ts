import { Injectable } from "@nestjs/common";
import { OtpType, AccountType, UserStatus, RegistrationStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { OtpUtil } from "@/common/utils/otp.util";
import { Otp } from "@/domain/otp/entities/otp.entity";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { InviteUserDto } from "@/presentation/auth/dto";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  InviteUserMetadata,
  InviteUserData,
} from "../interface/user.interface";
import { UserPolicy } from "../policies/user.policy";

/**
 * InviteUserUseCase
 * Invites a new user by email to join the platform
 * Validates inviter role hierarchy, creates user with INVITED status, generates invitation OTP
 */
@Injectable()
export class InviteUserUseCase {
  private readonly logger = new StructuredLogger(InviteUserUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly authPublisher: AuthEventPublisher,
    private readonly userPolicy: UserPolicy,
  ) {}

  async execute(
    data: InviteUserDto,
    payload: InviteUserMetadata,
  ): Promise<IApiResponse<InviteUserData>> {
    try {
      const { email, account_type, role } = data;
      const { invited_by } = payload;

      const inviter = await this.userRepo.findByIdDomain(invited_by);
      if (!inviter) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "id", "Inviter not found"),
        );
      }

      const inviterRoles = inviter.roles || [];
      const allowedRoles = inviterRoles.flatMap(
        role => UserPolicy.VALID_INVITATIONS[role] || [],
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

      const existingUser = await this.userRepo.findByEmail(email);
      if (existingUser) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "Email already registered"),
        );
      }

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

      const updatedUser = await this.userRepo.save(
        user.update({ invited_at: new Date() }),
      );

      await this.userRepo.save(
        inviter.update({ total_invited: inviter.total_invited + 1 }),
      );

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        OtpType.INVITATION,
      );
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        user_id: user.id,
        email,
        type: OtpType.INVITATION,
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
