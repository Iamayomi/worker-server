import { Injectable } from "@nestjs/common";
import { RedisCacheService } from "./redis-cache.service";
import { StructuredLogger } from "@/common/logging/structured-logger";

const ONLINE_USERS_KEY = "online:users";
const ONLINE_USER_TTL = 300; // 5 minutes

@Injectable()
export class OnlineUserService {
  private readonly logger = new StructuredLogger(OnlineUserService.name);

  constructor(private readonly redis: RedisCacheService) {}

  async addOnlineUser(userId: string, socketId: string): Promise<void> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    await this.redis.sadd(key, socketId);
    await this.redis.expire(key, ONLINE_USER_TTL);
    this.logger.debug("User socket added", {
      user_id: userId,
      socket_id: socketId,
    });
  }

  async removeOnlineUser(userId: string, socketId: string): Promise<void> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    await this.redis.srem(key, socketId);
    this.logger.debug("User socket removed", {
      user_id: userId,
      socket_id: socketId,
    });
  }

  async isUserOnline(userId: string): Promise<boolean> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    const count = await this.redis.scard(key);
    return count > 0;
  }

  async getOnlineUsers(userIds: string[]): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();
    const pipeline = this.redis.pipeline();
    for (const userId of userIds) {
      pipeline.scard(`${ONLINE_USERS_KEY}:${userId}`);
    }
    const results = await pipeline.exec();
    userIds.forEach((userId, index) => {
      const count = (results?.[index]?.[1] as number) ?? 0;
      result.set(userId, count > 0);
    });
    return result;
  }

  async getUserSockets(userId: string): Promise<string[]> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    return this.redis.smembers(key);
  }

  async refreshTtl(userId: string): Promise<void> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    await this.redis.expire(key, ONLINE_USER_TTL);
  }
}
