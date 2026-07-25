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
    await this.redis.set(key, socketId, ONLINE_USER_TTL);
    this.logger.debug("User marked online", { user_id: userId, socket_id: socketId });
  }

  async removeOnlineUser(userId: string, socketId: string): Promise<void> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    await this.redis.del(key);
    this.logger.debug("User marked offline", { user_id: userId, socket_id: socketId });
  }

  async isUserOnline(userId: string): Promise<boolean> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    const socketId = await this.redis.get(key);
    return socketId !== null;
  }

  async getOnlineUsers(userIds: string[]): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();
    for (const userId of userIds) {
      result.set(userId, await this.isUserOnline(userId));
    }
    return result;
  }

  async getUserSockets(userId: string): Promise<string[]> {
    const key = `${ONLINE_USERS_KEY}:${userId}`;
    const socketId = await this.redis.get(key);
    return socketId ? [socketId] : [];
  }
}
