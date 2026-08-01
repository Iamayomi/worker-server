import { Injectable } from "@nestjs/common";
import { UserRole } from "@/common";
import { StructuredLogger } from "../logging/structured-logger";

/**
 * Admin Privileges Utils
 * Helpers for determining admin-level access.
 */
@Injectable()
export class AdminPrivilegesUtils {
  private readonly logger = new StructuredLogger(AdminPrivilegesUtils.name);

  /**
   * Check if a user has admin privileges based on role.
   */
  hasAdminPrivileges(user: { roles?: UserRole[] }): boolean {
    const adminRoles = [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.SUPPORT,
      UserRole.MODERATOR,
    ];

    const hasPrivileges =
      user.roles?.some(role => adminRoles.includes(role)) ?? false;

    this.logger.debug("Admin privileges check", {
      has_privileges: hasPrivileges,
    });

    return hasPrivileges;
  }
}
