import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRole } from "@/common";

@Injectable()
export class TalentPolicy {
  private readonly logger = new StructuredLogger(TalentPolicy.name);

  async canViewPublic(): Promise<boolean> {
    return true;
  }

  async canViewOwn(roles: UserRole[], userId: string, profileUserId: string): Promise<boolean> {
    try {
      if (userId === profileUserId) return true;
      const allowed = roles.some(role =>
        [UserRole.SUPER_ADMIN, UserRole.SUPPORT, UserRole.MODERATOR].includes(role),
      );
      if (!allowed) {
        this.logger.warn("View talent profile denied: not owner or admin", {
          userId,
          profileUserId,
        });
      }
      return allowed;
    } catch (error) {
      this.logger.error("Talent profile policy canViewOwn failed", error);
      return false;
    }
  }

  async canUpdate(roles: UserRole[], userId: string, profileUserId: string): Promise<boolean> {
    try {
      if (userId === profileUserId) return true;
      const allowed = roles.includes(UserRole.SUPER_ADMIN);
      if (!allowed) {
        this.logger.warn("Update talent profile denied: not owner or SUPER_ADMIN", {
          userId,
          profileUserId,
        });
      }
      return allowed;
    } catch (error) {
      this.logger.error("Talent profile policy canUpdate failed", error);
      return false;
    }
  }
}
