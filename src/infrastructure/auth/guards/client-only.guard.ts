import { Request } from "express";
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AccountType } from "@/common";

/**
 * Restricts a route to client (employer) accounts. Billing is a client-only
 * feature; talents and admins are rejected even with a valid token.
 */
@Injectable()
export class ClientOnlyGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const { user } = ctx.switchToHttp().getRequest<Request>();

    if (!user) {
      throw new UnauthorizedException();
    }

    const accountType = user.accountType as AccountType | undefined;

    if (accountType !== AccountType.CLIENT) {
      throw new ForbiddenException(
        "Billing is available to client accounts only",
      );
    }

    return true;
  }
}
