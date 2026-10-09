import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserRole, AccountType, UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { User as DomainUser } from "@/domain/user/entities/user.entity";
import { PasswordUtils } from "@/common/utils/password.utils";
import { RolesUtil } from "@/common/utils/roles.util";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { EmailHandler } from "@/infrastructure/events/handlers/email.handler";
import { IApiResponse } from "@/common/interface/response.interface";
import { AddUserData } from "../interface/user.interface";
import { UserPolicy } from "../policies/user.policy";

interface AddUserInput {
  email: string;
  accountType: AccountType;
  roles: UserRole[];
  addedBy: string;
}

const ADMIN_ROLES = [UserRole.ADMIN, UserRole.SUPPORT, UserRole.MODERATOR];
const CLIENT_ROLES = [
  UserRole.CLIENT_OWNER,
  UserRole.CLIENT_ADMIN,
  UserRole.CLIENT_RECRUITER,
];

/**
 * AddUserUseCase
 * Lets a super admin directly create any user account with a generated
 * temporary password that is emailed to them (no invitation/accept step).
 */
@Injectable()
export class AddUserUseCase {
  private readonly logger = new StructuredLogger(AddUserUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordUtils: PasswordUtils,
    private readonly rolesUtil: RolesUtil,
    private readonly emailHandler: EmailHandler,
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {}

  async execute(data: AddUserInput): Promise<IApiResponse<AddUserData>> {
    try {
      const { email, accountType, roles, addedBy } = data;

      const adder = await this.userRepo.findByIdDomain(addedBy);
      if (!adder) {
        return ResponseBuilder.error(
          createAlreadyExistsError("User", "id", "Super admin not found"),
        );
      }

      const allowedRoles = (adder.roles || []).flatMap(
        role => UserPolicy.VALID_INVITATIONS[role] || [],
      );
      const invalidRoles = roles.filter(role => !allowedRoles.includes(role));
      if (invalidRoles.length > 0) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "User",
            "roles",
            `You cannot add users with role(s): ${invalidRoles.join(", ")}`,
          ),
        );
      }

      const rolesForAccountType =
        accountType === AccountType.CLIENT
          ? CLIENT_ROLES
          : accountType === AccountType.ADMIN
            ? ADMIN_ROLES
            : [UserRole.USER, UserRole.TALENT];
      const mismatchedRoles = roles.filter(
        role => !rolesForAccountType.includes(role),
      );
      if (mismatchedRoles.length > 0) {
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

      // Retry user creation with new referral code if unique constraint violation occurs
      const maxRetries = 3;
      let savedUser: DomainUser | null = null;
      let tempPassword = "";
      let referralCode = "";

      for (let attempt = 0; attempt < 3; attempt++) {
        const referralCode = await this.userRepo.generateUniqueReferralCode();

        const tempPassword = this.passwordUtils.generateSecurePassword(12);
        const hashed = await this.passwordUtils.hashPassword(tempPassword);

        try {
          const userEntity = await this.userRepo.create({
            email,
            password_hash: hashed.hash,
            account_type: accountType,
            roles: this.rolesUtil.buildDefaultRoles(roles),
            invited_by: addedBy,
            status: UserStatus.ACTIVE,
            email_verified: true,
            phone_verified: false,
            temp_password: true,
            referral_code: referralCode,
          });
          const user = this.userRepo.toDomain(userEntity);

          const savedUser = await this.userRepo.save(
            user.update({ invited_at: new Date() }),
          );

          const frontendUrl =
            this.configService.get("app", { infer: true })?.frontend_url ||
            "https://wokka.site";

          await this.emailHandler.sendAccountAddedEmail(email, tempPassword, {
            roles: roles.map(role => role.replace(/_/g, " ")).join(", "),
            loginUrl: `${frontendUrl}/login`,
          });

          this.logger.info("User added with temp password", {
            userId: savedUser.id,
            email: savedUser.email,
            addedBy,
            roles,
            accountType,
          });

          return ResponseBuilder.success(
            {
              user: savedUser.toJSON(),
            },
            "User added successfully",
            201,
          );
        } catch (error) {
          if (error instanceof Error && error.message.includes("duplicate key value violates unique constraint")) {
            if (attempt === 2) {
              this.logger.error("Failed to generate unique referral code after retries", error);
              throw error;
            }
            this.logger.warn("Referral code collision, retrying", { attempt: attempt + 1 });
            continue;
          }
          throw error;
        }
      }

      return ResponseBuilder.internalError("Failed to add user after retries");
    } catch (error) {
      this.logger.error("Add user failed", error);
      return ResponseBuilder.internalError("Failed to add user");
    }
  }
}