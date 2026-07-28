import { Request } from "express";
import { ROLES_KEY } from "@/common";
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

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

    // Array-based role check
    const userRoles: string[] = user.roles || [];
    const allowed = userRoles.some((role) => requiredRoles.includes(role));

    if (!allowed) {
      throw new ForbiddenException("Insufficient role");
    }

    return true;
  }
}
