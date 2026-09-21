import { Request } from "express";
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtValidationService } from "../jwt/jwt-validation.service";
import { IS_PUBLIC_KEY } from "@/common/decorators/auth.decorator";
import { UserContext } from "../interface/user-context.interface";
import { JwtPayload } from "../interface/jwt-payload.interface";

export { UserContext } from "../interface/user-context.interface";

@Injectable()
export class BearerTokenGuard implements CanActivate {
  constructor(
    private readonly jwtValidation: JwtValidationService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    if (isPublic) {
      const request = ctx.switchToHttp().getRequest<Request>();
      const auth = request.headers["authorization"];
      if (auth?.startsWith("Bearer ")) {
        try {
          const payload = await this.jwtValidation.validateToken(auth.slice(7));
          request.user = this.buildUserContext(payload);
        } catch {
          // Public route: ignore missing/invalid tokens, stay anonymous.
        }
      }
      return true;
    }

    const request = ctx.switchToHttp().getRequest<Request>();

    const auth = request.headers["authorization"];
    if (!auth || !auth.startsWith("Bearer ")) {
      throw new UnauthorizedException("Bearer token required");
    }

    const payload = await this.jwtValidation.validateToken(auth.slice(7));

    request.user = this.buildUserContext(payload);
    return true;
  }

  private buildUserContext(payload: JwtPayload): UserContext {
    return {
      userId: payload.sub,
      email: payload.email,
      accountType: payload.accountType,
      roles: payload.roles ?? [],
      sub: payload.sub,
      iss: payload.iss,
      aud: payload.aud as string,
      exp: payload.exp,
      iat: payload.iat,
      jti: payload.jti,
    };
  }
}

/**
 * Extend metadata to include user context
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserContext;
      bearerToken?: string;
    }
  }
}
