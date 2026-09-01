import { StructuredLogger } from "@/common/logging/structured-logger";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { BootstrapModule } from "./bootstrap/bootstrap.module";
import { MainBootstrapModule } from "./bootstrap/main.bootstrap";
import { configurationFactory } from "./config";
import {
  LoggingInterceptor,
  RequestMetricsInterceptor,
  ResponseInterceptor,
} from "./common/interceptors";
import { HttpExceptionFilter, RATE_LIMIT_CONSTANTS } from "./common";
import { PresentationModule } from "./presentation/presentation.module";
import { InfrastructureModule } from "./infrastructure/infrastructure.module";
import { DomainModule } from "./domain/domain.module";
import { EventsModule } from "./infrastructure/events/events.module";
// import { SeedingModule } from "./infrastructure/database/seeding/seeding.module";

/**
 * Gateway Service Root Module
 * Lightweight orchestration for API server functionality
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

    // Rate limiting for server protection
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
  ],
})
export class AppModule {
  private readonly logger = new StructuredLogger(AppModule.name);

  constructor() {
    this.logger.info("Worker Server API  - Application Module Initialized");
  }
}
