import { Injectable } from "@nestjs/common";
import { UserRole } from "@/common";

@Injectable()
export class AuditPolicy {
  canViewAudit(roles: UserRole[]): boolean {
    return roles.some(role =>
      [UserRole.SUPER_ADMIN, UserRole.SUPPORT, UserRole.MODERATOR].includes(
        role,
      ),
    );
  }
}
