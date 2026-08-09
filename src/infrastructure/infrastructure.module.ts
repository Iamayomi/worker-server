import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PasswordUtils } from "@/common/utils/password.utils";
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
import { SeedModule } from "./seed/seed.module";
import { GoogleCalendarService } from "./google-calendar/google-calendar.service";

@Module({
  imports: [
    DatabaseModule,
    SeedModule,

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
    PasswordUtils,
    GoogleCalendarService,
  ],
  exports: [
    DatabaseModule,
    JwtValidationService,
    JwtGenerationService,
    SessionService,
    BearerTokenGuard,
    WsJwtGuard,
    WsRateLimitGuard,
    PasswordUtils,
    GoogleCalendarService,
    JwtModule,
    CacheModule,
    CloudinaryModule,
    ResendModule,
    QueueModule,
    SeedModule,
  ],
})
export class InfrastructureModule {}
