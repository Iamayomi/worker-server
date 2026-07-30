import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRole } from "@/common";

@Injectable()
export class ClientPolicy {
  private readonly logger = new StructuredLogger(ClientPolicy.name);

  async canViewOwn(
    roles: UserRole[],
    userId: string,
    profileUserId: string,
  ): Promise<boolean> {
    try {
      if (userId === profileUserId) return true;
      const allowed = roles.some(role =>
        [UserRole.SUPER_ADMIN, UserRole.SUPPORT, UserRole.MODERATOR].includes(
          role,
        ),
      );
      if (!allowed) {
        this.logger.warn("View client profile denied: not owner or admin", {
          userId,
          profileUserId,
        });
      }
      return allowed;
    } catch (error) {
      this.logger.error("Client profile policy canViewOwn failed", error);
      return false;
    }
  }

  async canUpdate(
    roles: UserRole[],
    userId: string,
    profileUserId: string,
  ): Promise<boolean> {
    try {
      if (userId === profileUserId) return true;
      const allowed = roles.includes(UserRole.SUPER_ADMIN);
      if (!allowed) {
        this.logger.warn(
          "Update client profile denied: not owner or SUPER_ADMIN",
          {
            userId,
            profileUserId,
          },
        );
      }
      return allowed;
    } catch (error) {
      this.logger.error("Client profile policy canUpdate failed", error);
      return false;
    }
  }
}
