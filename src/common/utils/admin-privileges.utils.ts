import { Injectable } from "@nestjs/common";
import { Role, UserRole } from "@/common";

/**
 * Admin Privileges Utilities
 * Helpers for determining admin-level access.
 */
@Injectable()
export class AdminPrivilegesUtils {
  /**
   * Check if a user has admin privileges based on roles.
   */
  static hasAdminPrivileges(user: any): boolean {
    const elevatedRoles = [
      Role.SYSTEM_ADMIN,
      Role.ADMIN_PORTAL_ADMIN,
      Role.ADMIN_PORTAL_SUPPORT,
    ];
    const assignedRoles: Role[] = Array.isArray(user.roles) ? user.roles : [];

    if (assignedRoles.some(role => elevatedRoles.includes(role))) {
      return true;
    }

    // Legacy fallback: ensure classic ADMIN role can still access
    return user.role === UserRole.ADMIN;
  }

  /**
   * Instance wrapper for static hasAdminPrivileges.
   */
  hasAdminPrivileges(user: any): boolean {
    return AdminPrivilegesUtils.hasAdminPrivileges(user);
  }
}
