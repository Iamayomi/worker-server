import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRole } from "@/common";

@Injectable()
export class AuthPolicy {
  private readonly logger = new StructuredLogger(AuthPolicy.name);

  async canRegister(emailVerified: boolean): Promise<boolean> {
    try {
      if (!emailVerified) {
        this.logger.warn("Registration denied: email not verified");
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Auth policy canRegister failed", error);
      return false;
    }
  }

  async canLogin(accountActive: boolean, emailVerified: boolean): Promise<boolean> {
    try {
      if (!accountActive) {
        this.logger.warn("Login denied: account not active");
        return false;
      }
      if (!emailVerified) {
        this.logger.warn("Login denied: email not verified");
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Auth policy canLogin failed", error);
      return false;
    }
  }

  async canRefreshToken(sessionActive: boolean): Promise<boolean> {
    try {
      if (!sessionActive) {
        this.logger.warn("Token refresh denied: session not active");
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Auth policy canRefreshToken failed", error);
      return false;
    }
  }

  async canInvite(inviterRoles: UserRole[], targetRole: UserRole): Promise<boolean> {
    try {
      const validInvitations: Record<string, UserRole[]> = {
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
        [UserRole.SUPER_ADMIN]: Object.values(UserRole),
      };

      const allowed = inviterRoles.some(role =>
        validInvitations[role]?.includes(targetRole),
      );
      if (!allowed) {
        this.logger.warn("Invitation denied: insufficient role hierarchy", {
          inviterRoles,
          targetRole,
        });
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error("Auth policy canInvite failed", error);
      return false;
    }
  }
}
