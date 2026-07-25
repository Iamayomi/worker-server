import { StructuredLogger } from "@/common/logging/structured-logger";
import { Injectable, Logger } from "@nestjs/common";
import { RedisCacheService } from "./redis-cache.service";

export interface UsageCheckResult {
  allowed: boolean;
  current: number;
  limit: number;
  remaining: number;
  resetsAt: Date;
}

@Injectable()
export class UsageLimitService {
  private readonly logger = new StructuredLogger(UsageLimitService.name);

  constructor(private readonly redisCacheService: RedisCacheService) {}

  /**
   * Check daily usage limit for a feature.
   * Returns whether the action is allowed and remaining count.
   * Only increments the counter when the request is within limit.
   */
  async checkDailyLimit(
    userId: string,
    feature: string,
    limit: number,
  ): Promise<UsageCheckResult> {
    const dateKey = this.getDailyKey();
    const key = `usage:${userId}:${feature}:${dateKey}`;
    const ttlSeconds = 48 * 60 * 60; // 48 hours
    const resetsAt = this.getEndOfUtcDay();

    return this.checkLimit(key, limit, ttlSeconds, resetsAt);
  }

  /**
   * Check monthly usage limit for a feature.
   * Returns whether the action is allowed and remaining count.
   * Only increments the counter when the request is within limit.
   */
  async checkMonthlyLimit(
    userId: string,
    feature: string,
    limit: number,
  ): Promise<UsageCheckResult> {
    const monthKey = this.getMonthlyKey();
    const key = `usage:${userId}:${feature}:${monthKey}`;
    const ttlSeconds = 60 * 24 * 60 * 60; // 60 days
    const resetsAt = this.getEndOfUtcMonth();

    return this.checkLimit(key, limit, ttlSeconds, resetsAt);
  }

  /**
   * Get current usage count without incrementing.
   */
  async getDailyUsage(userId: string, feature: string): Promise<number> {
    const dateKey = this.getDailyKey();
    const key = `usage:${userId}:${feature}:${dateKey}`;
    return this.redisCacheService.getCounter(key);
  }

  async getMonthlyUsage(userId: string, feature: string): Promise<number> {
    const monthKey = this.getMonthlyKey();
    const key = `usage:${userId}:${feature}:${monthKey}`;
    return this.redisCacheService.getCounter(key);
  }

  private async checkLimit(
    key: string,
    limit: number,
    ttlSeconds: number,
    resetsAt: Date,
  ): Promise<UsageCheckResult> {
    if (!isFinite(limit)) {
      return {
        allowed: true,
        current: 0,
        limit,
        remaining: Infinity,
        resetsAt,
      };
    }

    try {
      // First check current count WITHOUT incrementing
      const current = await this.redisCacheService.getCounter(key);

      if (current >= limit) {
        // Already at or over limit — do NOT increment
        return {
          allowed: false,
          current,
          limit,
          remaining: 0,
          resetsAt,
        };
      }

      // Under limit — atomically increment and set TTL
      const newCount = await this.redisCacheService.incrementWithExpire(
        key,
        ttlSeconds,
      );

      const allowed = newCount <= limit;
      const remaining = Math.max(0, limit - newCount);

      return { allowed, current: newCount, limit, remaining, resetsAt };
    } catch (error) {
      this.logger.error(`Failed to check usage limit for key ${key}:`, error);
      // Fail open — allow the request if Redis is down
      return {
        allowed: true,
        current: 0,
        limit,
        remaining: limit,
        resetsAt,
      };
    }
  }

  private getDailyKey(): string {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
  }

  private getMonthlyKey(): string {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  private getEndOfUtcDay(): Date {
    const now = new Date();
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
    );
  }

  private getEndOfUtcMonth(): Date {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  }
}
