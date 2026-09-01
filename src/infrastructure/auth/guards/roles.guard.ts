import { Request } from "express";
import { ROLES_KEY, UserRole } from "@/common";
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

/**
 * ROLE_INTENDS
 * Explicit role hierarchy. A user holding a key role implicitly satisfies every
 * role listed for it (plus itself). SUPER_ADMIN can satisfy any role; ADMIN
 * satisfies the admin-family (SUPPORT/MODERATOR); client roles form their own
 * ladder; TALENT/USER are standalone. Modeled as explicit sets (not a single
 * rank) so account types (talent vs client) don't bleed into one another.
 */
export const ROLE_INTENDS: Record<UserRole, UserRole[]> = {
  [UserRole.SUPER_ADMIN]: [
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.SUPPORT,
    UserRole.MODERATOR,
    UserRole.CLIENT_OWNER,
    UserRole.CLIENT_ADMIN,
    UserRole.CLIENT_RECRUITER,
    UserRole.TALENT,
    UserRole.USER,
  ],
  [UserRole.ADMIN]: [UserRole.ADMIN, UserRole.SUPPORT, UserRole.MODERATOR],
  [UserRole.SUPPORT]: [UserRole.SUPPORT],
  [UserRole.MODERATOR]: [UserRole.MODERATOR],
  [UserRole.CLIENT_OWNER]: [
    UserRole.CLIENT_OWNER,
    UserRole.CLIENT_ADMIN,
    UserRole.CLIENT_RECRUITER,
    UserRole.USER,
  ],
  [UserRole.CLIENT_ADMIN]: [
    UserRole.CLIENT_ADMIN,
    UserRole.CLIENT_RECRUITER,
    UserRole.USER,
  ],
  [UserRole.CLIENT_RECRUITER]: [UserRole.CLIENT_RECRUITER, UserRole.USER],
  [UserRole.TALENT]: [UserRole.TALENT, UserRole.USER],
  [UserRole.USER]: [UserRole.USER],
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const requiredRoles = this.reflector.get<string[]>(
      ROLES_KEY,
      ctx.getHandler(),
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = ctx.switchToHttp().getRequest<Request>();

    if (!user) {
      throw new UnauthorizedException();
    }

    // A user satisfies a required role if they hold it directly or via an
    // implicit (hierarchical) grant.
    const userRoles: string[] = user.roles || [];
    const grantedRoles = new Set<string>();
    for (const role of userRoles) {
      for (const implied of ROLE_INTENDS[role as UserRole] || [role]) {
        grantedRoles.add(implied);
      }
    }

    const allowed = requiredRoles.some(required => grantedRoles.has(required));

    if (!allowed) {
      throw new ForbiddenException("Insufficient role");
    }

    return true;
  }
}
