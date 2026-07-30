import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRole } from "@/common";

@Injectable()
export class UserPolicy {
  static readonly VALID_INVITATIONS: Record<string, UserRole[]> = {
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

  private readonly logger = new StructuredLogger(UserPolicy.name);

  async canViewProfile(
    requestorRoles: UserRole[],
    targetUserId: string,
    requestorUserId: string,
  ): Promise<boolean> {
    try {
      if (requestorUserId === targetUserId) return true;
      const allowed = requestorRoles.some(role =>
        [UserRole.SUPER_ADMIN, UserRole.SUPPORT, UserRole.MODERATOR].includes(role),
      );
      if (!allowed) {
        this.logger.warn("View profile denied: insufficient permissions", {
          targetUserId,
          requestorUserId,
        });
      }
      return allowed;
    } catch (error) {
      this.logger.error("User policy canViewProfile failed", error);
      return false;
    }
  }

  async canListUsers(roles: UserRole[]): Promise<boolean> {
    try {
      const allowed = roles.some(role =>
        [UserRole.SUPER_ADMIN, UserRole.SUPPORT, UserRole.MODERATOR].includes(role),
      );
      if (!allowed) {
        this.logger.warn("List users denied: insufficient permissions");
      }
      return allowed;
    } catch (error) {
      this.logger.error("User policy canListUsers failed", error);
      return false;
    }
  }

  async canSuspendUser(roles: UserRole[]): Promise<boolean> {
    try {
      const allowed = roles.includes(UserRole.SUPER_ADMIN);
      if (!allowed) {
        this.logger.warn("Suspend user denied: requires SUPER_ADMIN");
      }
      return allowed;
    } catch (error) {
      this.logger.error("User policy canSuspendUser failed", error);
      return false;
    }
  }

  async canActivateUser(roles: UserRole[]): Promise<boolean> {
    try {
      const allowed = roles.includes(UserRole.SUPER_ADMIN);
      if (!allowed) {
        this.logger.warn("Activate user denied: requires SUPER_ADMIN");
      }
      return allowed;
    } catch (error) {
      this.logger.error("User policy canActivateUser failed", error);
      return false;
    }
  }
}
