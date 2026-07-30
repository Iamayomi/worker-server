import { Injectable } from "@nestjs/common";
import {
  UserRole,
  AccountType,
  UserStatus,
  RegistrationStatus,
} from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { PasswordUtils } from "@/common/utils/password.utils";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UserData } from "../interface/user.interface";

interface InviteTeamMemberInput {
  email: string;
  role: UserRole;
  accountType: AccountType;
  invitedBy: string;
}

@Injectable()
export class InviteTeamMemberUseCase {
  private readonly logger = new StructuredLogger(InviteTeamMemberUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordUtils: PasswordUtils,
  ) {}

  async execute(
    data: InviteTeamMemberInput,
  ): Promise<IApiResponse<{ user: UserData; tempPassword: string }>> {
    try {
      const { email, role, accountType, invitedBy } = data;

      const inviter = await this.userRepo.findByIdDomain(invitedBy);
      if (!inviter) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "id", "Inviter not found"),
        );
      }

      const canInviteTeam = await this.userRepo.hasAnyRole(invitedBy, [
        UserRole.CLIENT_OWNER,
        UserRole.CLIENT_ADMIN,
        UserRole.PARTNER_OWNER,
        UserRole.PARTNER_ADMIN,
      ]);
      if (!canInviteTeam) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "role",
            "Only client/partner owners and admins can invite team members",
          ),
        );
      }

      const existingUser = await this.userRepo.findByEmail(email);
      if (existingUser) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "Email already registered"),
        );
      }

      const tempPassword = this.passwordUtils.generateSecurePassword(12);
      const hashed = await this.passwordUtils.hashPassword(tempPassword);

      const userEntity = await this.userRepo.create({
        email,
        password_hash: hashed.hash,
        account_type: accountType,
        roles: [role],
        invited_by: invitedBy,
        status: UserStatus.ACTIVE,
        registration_step: 1,
        registration_status: RegistrationStatus.COMPLETED,
        email_verified: true,
        phone_verified: false,
        temp_password: true,
      });
      const user = this.userRepo.toDomain(userEntity);

      const updatedUser = await this.userRepo.save(
        user.update({ invited_at: new Date() }),
      );

      await this.userRepo.save(
        inviter.update({ total_invited: inviter.total_invited + 1 }),
      );

      this.logger.info("Team member invited with temp password", {
        userId: user.id,
        email: user.email,
        invitedBy,
        role,
      });

      return ResponseBuilder.success(
        {
          user: updatedUser.toJSON(),
          tempPassword,
        },
        "Team member invited successfully",
        201,
      );
    } catch (error) {
      this.logger.error("Team member invitation failed", error);
      return ResponseBuilder.internalError("Failed to invite team member");
    }
  }
}
