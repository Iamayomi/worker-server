import { Request } from "express";
import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { JwtValidationService } from "../jwt/jwt-validation.service";

/**
 * Guard that authenticates the request when a bearer token is present but
 * allows the request through when no token is supplied. Populates
 * `req.user` only when a valid token is provided.
 */
@Injectable()
export class OptionalBearerTokenGuard implements CanActivate {
  constructor(private readonly jwtValidation: JwtValidationService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const request = ctx.switchToHttp().getRequest<Request>();
    const auth = request.headers["authorization"];

    if (!auth || !auth.startsWith("Bearer ")) {
      return true;
    }

    try {
      const token = auth.slice(7);
      const payload = await this.jwtValidation.validateToken(token);

      request.user = {
        userId: payload.sub,
        email: payload.email,
        accountType: payload.accountType,
        roles: payload.roles,
        sub: payload.sub,
        iss: payload.iss,
        aud: payload.aud as string,
        exp: payload.exp,
        iat: payload.iat,
      };
    } catch {
      // Invalid token on an optional endpoint — treat as guest
    }

    return true;
  }
}
