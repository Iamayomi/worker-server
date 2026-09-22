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
import { GoogleCalendarModule } from "./google-calendar/google-calendar.module";
import { GoogleGmailModule } from "./google-gmail/google-gmail.module";
import { GoogleOauthModule } from "./google-oauth/google-oauth.module";
import { FlutterwaveModule } from "./flutterwave/flutterwave.module";
import { TurnstileModule } from "./turnstile/turnstile.module";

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
    GoogleOauthModule,
    GoogleCalendarModule,
    GoogleGmailModule,
    FlutterwaveModule,
    ResendModule,
    QueueModule,
    TurnstileModule,
  ],
  providers: [
    JwtValidationService,
    JwtGenerationService,
    SessionService,
    BearerTokenGuard,
    WsJwtGuard,
    WsRateLimitGuard,
    PasswordUtils,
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
    JwtModule,
    CacheModule,
    CloudinaryModule,
    GoogleOauthModule,
    GoogleCalendarModule,
    GoogleGmailModule,
    FlutterwaveModule,
    ResendModule,
    QueueModule,
    SeedModule,
    TurnstileModule,
  ],
})
export class InfrastructureModule {}
