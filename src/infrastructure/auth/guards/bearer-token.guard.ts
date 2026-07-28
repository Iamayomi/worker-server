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
      return true;
    }

    const request = ctx.switchToHttp().getRequest<Request>();

    const auth = request.headers["authorization"];
    if (!auth || !auth.startsWith("Bearer ")) {
      throw new UnauthorizedException("Bearer token required");
    }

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
    return true;
  }
}

/**
 * User Context Interface for metadata
 */
export interface UserContext {
  userId: string;
  email?: string;
  accountType?: string;
  roles?: string[];
  // JWT claims
  sub: string;
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  [key: string]: any;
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
