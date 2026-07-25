import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { RedisCacheService } from "./redis-cache.service";
import { UsageLimitService } from "./usage-limit.service";
import { OnlineUserService } from "./online-user.service";

@Module({
  imports: [ConfigModule],
  providers: [RedisCacheService, UsageLimitService, OnlineUserService],
  exports: [RedisCacheService, UsageLimitService, OnlineUserService],
})
export class CacheModule {}
