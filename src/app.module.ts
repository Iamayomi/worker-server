import { StructuredLogger } from "@/common/logging/structured-logger";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { RoleBasedThrottlerGuard } from "./infrastructure/auth/guards/role-based-throttler.guard";
import { BootstrapModule } from "./bootstrap/bootstrap.module";
import { MainBootstrapModule } from "./bootstrap/main.bootstrap";
import { configurationFactory } from "./config";
import {
  LoggingInterceptor,
  RequestMetricsInterceptor,
  ResponseInterceptor,
} from "./common/interceptors";
import {
  AllExceptionsFilter,
  HttpExceptionFilter,
  RATE_LIMIT_CONSTANTS,
} from "./common";
import { PresentationModule } from "./presentation/presentation.module";
import { InfrastructureModule } from "./infrastructure/infrastructure.module";
import { DomainModule } from "./domain/domain.module";
import { EventsModule } from "./infrastructure/events/events.module";
// import { SeedingModule } from "./infrastructure/database/seeding/seeding.module";

/**
 * Gateway Service Root Module
 * Lightweight orchestration for API Gateway functionality
 */
@Module({
  imports: [
    // Global configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configurationFactory],
      envFilePath: [".env.local", ".env"],
      validationOptions: {
        allowUnknown: true,
        abortEarly: false,
      },
    }),

    // Rate limiting for Gateway protection
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [
          {
            name: "global",
            ttl: RATE_LIMIT_CONSTANTS.DEFAULT_WINDOW_MS,
            limit: RATE_LIMIT_CONSTANTS.DEFAULT_MAX_REQUESTS,
          },
          {
            name: "per-user",
            ttl: RATE_LIMIT_CONSTANTS.PER_USER_WINDOW_MS,
            limit: RATE_LIMIT_CONSTANTS.PER_USER_MAX_REQUESTS,
          },
        ],
      }),
    }),

    // Bootstrap services
    MainBootstrapModule,
    BootstrapModule,
    InfrastructureModule,
    PresentationModule,
    DomainModule,
    EventsModule,
    // SeedingModule,
  ],
  providers: [
    // Global rate limiting (role-aware)
    {
      provide: APP_GUARD,
      useClass: RoleBasedThrottlerGuard,
    },

    // Global request logging
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },

    // Global request metrics recording
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestMetricsInterceptor,
    },

    // Global response formatting
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },

    // Global exception handling
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    // Catch-all for unhandled errors (must come after HttpExceptionFilter so
    // HttpExceptions are routed to the more specific filter)
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {
  private readonly logger = new StructuredLogger(AppModule.name);

  constructor() {
    this.logger.info("Worker Server API  - Application Module Initialized");
  }
}
