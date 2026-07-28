import { Injectable } from "@nestjs/common";
import { UserRole } from "@/common";

/**
 * Admin Privileges Utilities
 * Helpers for determining admin-level access.
 */
@Injectable()
export class AdminPrivilegesUtils {
  /**
   * Check if a user has admin privileges based on role.
   */
  static hasAdminPrivileges(user: any): boolean {
    const adminRoles = [
      UserRole.SUPER_ADMIN,
      UserRole.SUPPORT,
      UserRole.MODERATOR,
    ];
    return user.roles?.some(role => adminRoles.includes(role));
  }

  /**
   * Instance wrapper for static hasAdminPrivileges.
   */
  hasAdminPrivileges(user: any): boolean {
    return AdminPrivilegesUtils.hasAdminPrivileges(user);
  }
}
