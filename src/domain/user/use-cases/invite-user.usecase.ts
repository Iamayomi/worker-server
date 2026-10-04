import { Injectable } from "@nestjs/common";
import { OtpType, AccountType, UserRole, UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { OtpUtil } from "@/common/utils/otp.util";
import { RolesUtil } from "@/common/utils/roles.util";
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
    private readonly rolesUtil: RolesUtil,
    private readonly planGuard: PlanGuardUseCase,
  ) {}

  async execute(
    data: InviteUserDto,
    payload: InviteUserMetadata,
  ): Promise<IApiResponse<InviteUserData>> {
    try {
      const { email, account_type, roles } = data;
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
      const invalidRoles = roles.filter(role => !allowedRoles.includes(role));
      if (invalidRoles.length > 0) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "roles",
            `You cannot invite users with role(s): ${invalidRoles.join(", ")}`,
          ),
        );
      }

      const ADMIN_ROLES = [
        UserRole.ADMIN,
        UserRole.SUPPORT,
        UserRole.MODERATOR,
      ];
      const CLIENT_ROLES = [
        UserRole.CLIENT_OWNER,
        UserRole.CLIENT_ADMIN,
        UserRole.CLIENT_RECRUITER,
      ];

      const invalidAccountTypeRoles = roles.filter(
        role =>
          (account_type === AccountType.CLIENT &&
            !CLIENT_ROLES.includes(role)) ||
          (account_type === AccountType.ADMIN && !ADMIN_ROLES.includes(role)),
      );
      if (invalidAccountTypeRoles.length > 0) {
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

      const CLIENT_TEAM_ROLES = [
        UserRole.CLIENT_ADMIN,
        UserRole.CLIENT_RECRUITER,
      ];
      const isClientInvite =
        account_type === AccountType.CLIENT &&
        roles.some(r => CLIENT_TEAM_ROLES.includes(r));
      if (isClientInvite) {
        const entitlement = await this.planGuard.getEntitlement(invited_by);
        const currentSeats = await this.userRepo.countRecruiterSeatsByInviter(
          invited_by,
          CLIENT_TEAM_ROLES,
        );
        if (currentSeats >= entitlement.limits.maxRecruiterSeats) {
          return ResponseBuilder.error(
            createAlreadyExistsError(
              "User",
              "roles",
              `You have reached the maximum of ${entitlement.limits.maxRecruiterSeats} recruiter seat(s) on the ${entitlement.effectivePlan} plan. Please upgrade to add more team members.`,
            ),
          );
        }
      }

      const userEntity = await this.userRepo.create({
        email,
        account_type,
        roles: this.rolesUtil.buildDefaultRoles(roles),
        invited_by,
        status: UserStatus.INVITED,
        email_verified: false,
        phone_verified: false,
      });
      const user = this.userRepo.toDomain(userEntity);

      const updatedUser = await this.userRepo.save(
        user.update({ invited_at: new Date() }),
      );

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        OtpType.INVITATION,
      );
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const hashedCode = await this.otpUtil.hashOtp(code);

      const otpEntity = Otp.create({
        reference,
        code: hashedCode,
        user_id: user.id,
        email,
        type: OtpType.INVITATION,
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
        undefined,
        code,
      );

      this.logger.info("User invited successfully", {
        userId: user.id,
        email: user.email,
        invitedBy: invited_by,
        roles,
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
