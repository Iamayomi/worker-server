import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import {
  BearerTokenGuard,
  JwtGenerationService,
  JwtValidationService,
  SessionService,
} from "./auth";
import { WsJwtGuard } from "./auth/guards/ws-jwt.guard";
import { WsRateLimitGuard } from "./auth/guards/ws-rate-limit.guard";
import { CacheModule } from "./cache";
import { CloudinaryModule } from "./cloudinary/cloudinary.module";
import { DatabaseModule } from "./database";
import { ResendModule } from "./resend/resend.module";
import { QueueModule } from "./queue/queue.module";

@Module({
  imports: [
    DatabaseModule,

    JwtModule.registerAsync({
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>("jwt.secret", "dev-secret-key"),
        signOptions: {
          expiresIn: configService.get<string>("jwt.expires_in", "24h") as any,
        },
      }),
      inject: [ConfigService],
    }),

    CacheModule,
    CloudinaryModule,
    ResendModule,
    QueueModule,
  ],
  providers: [
    JwtValidationService,
    JwtGenerationService,
    SessionService,
    BearerTokenGuard,
    WsJwtGuard,
    WsRateLimitGuard,
  ],
  exports: [
    DatabaseModule,
    JwtValidationService,
    JwtGenerationService,
    SessionService,
    BearerTokenGuard,
    WsJwtGuard,
    WsRateLimitGuard,
    JwtModule,
    CacheModule,
    CloudinaryModule,
    ResendModule,
    QueueModule,
  ],
})
export class InfrastructureModule {}
