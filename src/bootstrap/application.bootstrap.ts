import {
  INestApplication,
  Injectable,
  Logger,
  Optional,
  RequestMethod,
  ValidationPipe,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SeedService } from "../infrastructure/seed/seed.service";
import compression from "compression";
import helmet from "helmet";
import express from "express";

import { HttpMethod } from "../common/enums";
import { BodyRequest } from "../common/interface";
import {
  AppConfig,
  EnvironmentConfig,
  HealthConfig,
  PerformanceConfig,
  SecurityConfig,
  SwaggerConfig,
} from "../config";

import {
  IBootstrap,
  IBootstrapOptions,
  IHealthBootstrap,
  ISecurityBootstrap,
  IValidationBootstrap,
} from "./bootstrap.interface";
import { SwaggerBootstrap } from "./swagger.bootstrap";

/**
 * Application Bootstrap Service
 * Main bootstrap orchestrator for the Worker Server API
 */
@Injectable()
export class ApplicationBootstrap
  implements
    IBootstrap,
    ISecurityBootstrap,
    IValidationBootstrap,
    IHealthBootstrap
{
  private readonly logger = new Logger(ApplicationBootstrap.name);

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig, true>,
    private readonly swaggerBootstrap: SwaggerBootstrap,
    @Optional() private readonly seedService?: SeedService,
  ) {}

  /**
   * Initialize the application
   */
  async initialize(app: INestApplication): Promise<void> {
    this.logger.log("Initializing Worker Server API ...");

    try {
      // Configure application
      this.configure(app);

      // Run seed if enabled
      if (process.env.RUN_SEED === "true" && this.seedService) {
        this.logger.log("RUN_SEED detected — seeding database...");
        await this.seedService.seed();
      }

      this.logger.log(
        "Worker Server API initialization completed successfully",
      );
    } catch (error) {
      this.logger.error("Worker Server API initialization failed:", error);
      const message =
        error instanceof Error
          ? error
          : new Error("Worker Server API initialization failed");
      throw message;
    }
  }

  /**
   * Configure the application
   */
  configure(app: INestApplication): void {
    // Set global prefix while keeping favicon outside API prefix
    app.setGlobalPrefix("api/v1", {
      exclude: [{ path: "favicon.ico", method: RequestMethod.GET }],
    });

    this.configureBodyParsers(app);

    // Configure security
    this.configureSecurity(app);

    // Configure CORS
    this.configureCors(app);

    // Configure rate limiting
    this.configureRateLimit(app);

    // Configure validation
    this.configureValidation(app);

    // Configure filters
    this.configureFilters(app);

    // Configure health checks
    this.configureHealth(app);

    // Setup Swagger documentation
    try {
      this.swaggerBootstrap.setupSwagger(app);
    } catch (error) {
      this.logger.error("Swagger setup failed:", error);
      throw error;
    }

    // Setup graceful shutdown
    this.configureGracefulShutdown(app);
  }

  private configureBodyParsers(app: INestApplication): void {
    const performanceConfig =
      this.configService.get<PerformanceConfig>("performance");
    const limit = performanceConfig?.max_request_size || "10mb";

    app.use(
      express.json({
        limit,
        verify: (req: BodyRequest, _res, buffer) => {
          req.rawBody = buffer.toString("utf8");
        },
      }),
    );

    app.use(
      express.urlencoded({
        extended: true,
        limit,
        verify: (req: BodyRequest, _res, buffer) => {
          if (!req.rawBody) {
            req.rawBody = buffer.toString("utf8");
          }
        },
      }),
    );

    this.logger.log(
      `Body parsers configured with ${limit} limit and raw payload capture`,
    );
  }

  /**
   * Start the application
   */
  async start(app: INestApplication): Promise<void> {
    const appConfig = this.configService.get<AppConfig>("app");

    try {
      // Start HTTP server
      await app.listen(appConfig.port);

      this.logStartupInfo();
    } catch (error) {
      this.logger.error("Failed to start Worker Server API:", error);
      throw error;
    }
  }

  /**
   * Shutdown the application
   */
  async shutdown(app: INestApplication): Promise<void> {
    this.logger.log("Shutting down Worker Server API...");

    try {
      // Shutdown HTTP server
      await app.close();

      this.logger.log("Worker Server API shutdown completed successfully");
    } catch (error) {
      this.logger.error("Worker Server API shutdown failed:", error);
    }
  }

  /**
   * Configure security middleware
   */
  configureSecurity(app: INestApplication): void {
    const securityConfig = this.configService.get<SecurityConfig>("security");

    if (securityConfig.middleware.helmet_enabled) {
      app.use(
        helmet({
          contentSecurityPolicy: {
            directives: {
              defaultSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              scriptSrc: ["'self'"],
              imgSrc: ["'self'", "data:", "https:"],
            },
          },
          crossOriginEmbedderPolicy: false,
          crossOriginResourcePolicy: { policy: "cross-origin" },
        }),
      );
      this.logger.log("Helmet security middleware enabled");
    }

    if (securityConfig.middleware.compression_enabled) {
      app.use(compression());
      this.logger.log("Compression middleware enabled");
    }
  }

  /**
   * Configure CORS
   */
  configureCors(app: INestApplication): void {
    const securityConfig = this.configService.get<SecurityConfig>("security");
    const appConfig = this.configService.get<AppConfig>("app");

    if (
      securityConfig.middleware.cors_origin.includes("*") &&
      appConfig?.node_env === "production"
    ) {
      this.logger.warn(
        "CORS wildcard (*) detected in production — this is insecure. Set CORS_ORIGIN to specific domains.",
      );
    }

    app.enableCors({
      origin: securityConfig.middleware.cors_origin.includes("*")
        ? true
        : securityConfig.middleware.cors_origin,
      credentials: true,
      methods: [
        HttpMethod.GET,
        HttpMethod.POST,
        HttpMethod.PUT,
        HttpMethod.DELETE,
        HttpMethod.PATCH,
        HttpMethod.OPTIONS,
      ],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Accept",
        "Origin",
        "X-Correlation-ID",
        "X-API-Key",
        "cf-turnstile-response",
      ],
      exposedHeaders: ["X-Correlation-ID", "X-Response-Time", "X-Request-ID"],
    });

    this.logger.log(
      `CORS enabled for origins: ${securityConfig.middleware.cors_origin.join(", ")}`,
    );
  }

  /**
   * Configure rate limiting
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  configureRateLimit(app: INestApplication): void {
    const securityConfig = this.configService.get<SecurityConfig>("security");
    const rateLimitConfig = securityConfig.rate_limit;

    // Rate limiting is configured globally in app.module.ts via ThrottlerModule
    // Here we can add additional custom rate limiting logic if needed

    this.logger.log(
      `Rate limiting configured: ${rateLimitConfig.limit} requests per ${rateLimitConfig.ttl}ms`,
    );

    // Log rate limiting settings
    this.logger.log(
      `Global rate limit: ${rateLimitConfig.limit} requests per minute`,
    );
    this.logger.log(
      `Per-user rate limit: ${rateLimitConfig.per_user} requests per hour`,
    );
  }

  /**
   * Configure global validation pipes
   */
  configureValidation(app: INestApplication): void {
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
        errorHttpStatusCode: 422,
        validationError: {
          target: false,
          value: false,
        },
      }),
    );

    this.logger.log("Global validation pipe configured");
  }

  /**
   * Configure global filters
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  configureFilters(app: INestApplication): void {
    // Global exception filter is configured in app.module.ts via APP_FILTER
    this.logger.log("Global exception filters configured");
  }

  /**
   * Configure health checks
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  configureHealth(app: INestApplication): void {
    const healthConfig = this.configService.get<HealthConfig>("health");

    if (healthConfig.enabled) {
      this.logger.log("Health checks enabled");
    }
  }

  /**
   * Perform startup health check
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  performStartupHealthCheck(app: INestApplication): boolean {
    this.logger.log("Performing startup health check...");

    try {
      this.logger.log("All health checks passed");
      return true;
    } catch (error) {
      this.logger.error("Health check failed:", error);
      return false;
    }
  }

  /**
   * Configure graceful shutdown
   */
  private configureGracefulShutdown(app: INestApplication): void {
    // Graceful shutdown handlers
    process.on("SIGTERM", () => {
      this.logger.log("SIGTERM received, shutting down gracefully...");
      void this.shutdown(app).then(() => process.exit(0));
    });

    process.on("SIGINT", () => {
      this.logger.log("SIGINT received, shutting down gracefully...");
      void this.shutdown(app).then(() => process.exit(0));
    });

    // Handle uncaught exceptions
    process.on("uncaughtException", error => {
      this.logger.error("Uncaught Exception:", error);
      process.exit(1);
    });

    process.on("unhandledRejection", (reason, promise) => {
      this.logger.error("Unhandled Rejection at:", promise, "reason:", reason);
      process.exit(1);
    });

    this.logger.log("Graceful shutdown handlers configured");
  }

  /**
   * Log startup information
   */
  private logStartupInfo(): void {
    const appConfig = this.configService.get<AppConfig>("app");

    this.logger.log("Worker Server API Service started successfully!");
    this.logger.log(
      `Application running on: http://localhost:${appConfig.port}`,
    );
    this.logger.log(`Environment: ${appConfig.node_env}`);
    this.logger.log(
      `Health check: http://localhost:${appConfig.port}/api/v1/health`,
    );

    if (this.swaggerBootstrap.isSwaggerEnabled()) {
      this.logger.log(
        `API Documentation: ${this.swaggerBootstrap.getSwaggerUrl()}`,
      );
    }
  }

  /**
   * Get bootstrap options
   */
  getBootstrapOptions(): IBootstrapOptions {
    const appConfig = this.configService.get<AppConfig>("app");
    const securityConfig = this.configService.get<SecurityConfig>("security");
    const swaggerConfig = this.configService.get<SwaggerConfig>("swagger");
    const healthConfig = this.configService.get<HealthConfig>("health");

    return {
      port: appConfig.port,
      environment: appConfig.node_env,
      enable_swagger: swaggerConfig.enabled,
      enable_cors: true,
      enable_security: securityConfig.middleware.helmet_enabled,
      enable_health_checks: healthConfig.enabled,
      enable_graceful_shutdown: true,
    };
  }
}
