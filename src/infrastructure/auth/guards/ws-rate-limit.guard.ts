import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { WsException } from "@nestjs/websockets";
import { RedisCacheService } from "@/infrastructure/cache/redis-cache.service";
import { StructuredLogger } from "@/common/logging/structured-logger";

const WS_RATE_LIMIT_WINDOW = 60; // seconds
const WS_RATE_LIMIT_MAX = 30; // messages per window

@Injectable()
export class WsRateLimitGuard implements CanActivate {
  private readonly logger = new StructuredLogger(WsRateLimitGuard.name);

  constructor(private readonly redis: RedisCacheService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient();
    const userId = client.data?.userId;

    if (!userId) {
      return true; // let auth guard handle this
    }

    const result = await this.redis.incrementRateLimit(
      `ws:${userId}`,
      WS_RATE_LIMIT_WINDOW,
      WS_RATE_LIMIT_MAX,
    );

    if (result.blocked) {
      this.logger.warn("WebSocket rate limit exceeded", { userId });
      throw new WsException("Rate limit exceeded. Try again later.");
    }

    return true;
  }
}
