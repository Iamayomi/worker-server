import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserRole, AccountType, UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import { PasswordUtils } from "@/common/utils/password.utils";
import { RolesUtil } from "@/common/utils/roles.util";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { EmailHandler } from "@/infrastructure/events/handlers/email.handler";
import { IApiResponse } from "@/common/interface/response.interface";
import { InviteTeamMemberData } from "../interface/user.interface";
import { UserPolicy } from "../policies/user.policy";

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
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly rolesUtil: RolesUtil,
    private readonly planGuard: PlanGuardUseCase,
    private readonly emailHandler: EmailHandler,
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {}

  async execute(
    data: InviteTeamMemberInput,
  ): Promise<IApiResponse<InviteTeamMemberData>> {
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
      ]);
      if (!canInviteTeam) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "role",
            "Only client owners and admins can invite team members",
          ),
        );
      }

      if (accountType !== AccountType.CLIENT) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "account_type",
            "Client team members must have the client account type",
          ),
        );
      }

      const clientTeamRoles = [
        UserRole.CLIENT_ADMIN,
        UserRole.CLIENT_RECRUITER,
      ];
      if (!clientTeamRoles.includes(role)) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "role",
            "Clients can only invite CLIENT_ADMIN or CLIENT_RECRUITER team members",
          ),
        );
      }

      const inviterRoles = inviter.roles || [];
      const allowedRoles = inviterRoles.flatMap(
        inviterRole => UserPolicy.VALID_INVITATIONS[inviterRole] || [],
      );
      if (!allowedRoles.includes(role)) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "role",
            "You do not have permission to invite a user with this role",
          ),
        );
      }

      const existingUser = await this.userRepo.findByEmail(email);
      if (existingUser) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "email", "Email already registered"),
        );
      }

      const entitlement = await this.planGuard.getEntitlement(invitedBy);
      const currentSeats = await this.userRepo.countRecruiterSeatsByInviter(
        invitedBy,
        [UserRole.CLIENT_ADMIN, UserRole.CLIENT_RECRUITER],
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

      const tempPassword = this.passwordUtils.generateSecurePassword(12);
      const hashed = await this.passwordUtils.hashPassword(tempPassword);

      const userEntity = await this.userRepo.create({
        email,
        password_hash: hashed.hash,
        account_type: accountType,
        roles: this.rolesUtil.buildDefaultRoles([role]),
        invited_by: invitedBy,
        status: UserStatus.ACTIVE,
        email_verified: true,
        phone_verified: false,
        temp_password: true,
      });
      const user = this.userRepo.toDomain(userEntity);

      const updatedUser = await this.userRepo.save(
        user.update({ invited_at: new Date() }),
      );

      const frontendUrl =
        this.configService.get("app", { infer: true })?.frontend_url ||
        "https://wokka.site";

      const clientProfile =
        await this.clientProfileRepo.findByUserId(invitedBy);

      await this.emailHandler.sendTeamMemberInviteEmail(email, tempPassword, {
        inviterEmail: inviter.email,
        companyName: clientProfile?.company_name,
        role,
        loginUrl: `${frontendUrl}/login`,
      });

      this.logger.info("Team member invited with temp password", {
        userId: user.id,
        email: user.email,
        invitedBy,
        role,
      });

      return ResponseBuilder.success(
        {
          user: updatedUser.toJSON(),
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
