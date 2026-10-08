import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { REQUIRE_TURNSTILE_KEY } from "@/common/decorators/turnstile.decorator";
import { TurnstileService } from "./turnstile.service";

/**
 * Standard header name Cloudflare's widget sends the token in.
 */
const TURNSTILE_HEADER = "cf-turnstile-response";

/**
 * TurnstileGuard
 *
 * Global guard that only activates on endpoints annotated with
 * `@RequireTurnstile()`. It reads the browser-issued token from the
 * `cf-turnstile-response` header and verifies it against Cloudflare.
 * When Turnstile is not configured, the check is skipped.
 */
@Injectable()
export class TurnstileGuard implements CanActivate {
  constructor(
    private readonly turnstile: TurnstileService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_TURNSTILE_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    if (!required) return true;
    if (!this.turnstile.isEnabled) return true;

    const request = ctx.switchToHttp().getRequest<Request>();
    const token = request.headers[TURNSTILE_HEADER] as string | undefined;

    const valid = await this.turnstile.verifyToken(token ?? "", request.ip);
    if (!valid) {
      throw new ForbiddenException(
        "Bot verification failed. Please retry the challenge.",
      );
    }

    return true;
  }
}
