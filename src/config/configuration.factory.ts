import {
  AppConfig,
  CacheConfig,
  CloudinaryConfig,
  DatabaseConfig,
  DevelopmentConfig,
  EnvironmentConfig,
  FirebaseConfig,
  GoogleConfig,
  MicrosoftConfig,
  InterviewProvidersConfig,
  FlutterwaveConfig,
  HealthConfig,
  JwtConfig,
  LoggingConfig,
  MonitoringConfig,
  OtpConfig,
  PerformanceConfig,
  SecurityConfig,
  SeedingConfig,
  SwaggerConfig,
  ResendConfig,
  TurnstileConfig,
} from "./config.types";

/**
 * Configuration Factory
 * Creates configuration object from environment variables with proper defaults
 */
export const configurationFactory = (): EnvironmentConfig => {
  // Helper to strip wrapping quotes from env values
  const stripQuotes = (value: string | undefined): string | undefined => {
    if (!value) return value;
    const trimmed = value.trim();
    // Remove one leading and one trailing quote/backtick if present
    return trimmed.replace(/^["'`]/, "").replace(/["'`]$/, "");
  };
  // Helper function to parse boolean
  const parseBoolean = (
    value: string | undefined,
    defaultValue: boolean = false,
  ): boolean => {
    if (!value) return defaultValue;
    return value.toLowerCase() === "true";
  };

  // Helper function to parse number
  const parseNumber = (
    value: string | undefined,
    defaultValue: number,
  ): number => {
    if (!value) return defaultValue;
    const unquoted = stripQuotes(value);
    if (!unquoted) return defaultValue;
    const parsed = parseInt(unquoted, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  // Helper function to parse array
  const parseArray = (
    value: string | undefined,
    defaultValue: string[] = [],
  ): string[] => {
    if (!value) return defaultValue;
    return value
      .split(",")
      .map(item => stripQuotes(item)?.trim() || "")
      .filter(Boolean);
  };

  // Application Configuration
  const app: AppConfig = {
    port: parseNumber(process.env.PORT, 8080),
    node_env: process.env.NODE_ENV || "development",
    app_name: process.env.APP_NAME || "wokka_server",
    app_version: process.env.APP_VERSION || "1.0.0",
    frontend_url: process.env.FRONTEND_URL || "https://wokka.site",
  };

  // JWT Configuration — secret is required, no default fallback
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is required");
  }
  const jwt: JwtConfig = {
    secret: process.env.JWT_SECRET,
    expires_in: process.env.JWT_EXPIRES_IN || "24h",
    refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  };

  // Database Configuration
  const database: DatabaseConfig = {
    uri:
      process.env.DATABASE_URL ||
      "postgresql://postgres:myserver@localhost:5432/wokka_db",
    max_pool_size: parseNumber(process.env.DB_MAX_POOL_SIZE, 10),
    min_pool_size: parseNumber(process.env.DB_MIN_POOL_SIZE, 5),
    connect_timeout_ms: parseNumber(process.env.DB_CONNECT_TIMEOUT_MS, 10000),
    idle_timeout_ms: parseNumber(process.env.DB_IDLE_TIMEOUT_MS, 30000),
    ssl: process.env.DB_SSL === "true" || process.env.DB_SSL === "1",
    ssl_reject_unauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
    synchronize:
      process.env.DB_SYNCHRONIZE === "true" ||
      process.env.DB_SYNCHRONIZE === "1",
  };

  // Cloudinary Configuration
  const cloudinary: CloudinaryConfig = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "your-cloud-name",
    api_key: process.env.CLOUDINARY_API_KEY || "your-api-key",
    api_secret: process.env.CLOUDINARY_API_SECRET || "your-api-secret",
  };

  // Security Configuration
  const security: SecurityConfig = {
    middleware: {
      cors_origin: parseArray(process.env.CORS_ORIGIN, [
        "http://localhost:3001",
      ]),
      helmet_enabled: parseBoolean(process.env.HELMET_ENABLED, true),
      compression_enabled: parseBoolean(process.env.COMPRESSION_ENABLED, true),
    },
    bcrypt: {
      salt_rounds: parseNumber(process.env.BCRYPT_SALT_ROUNDS, 12),
    },
    rate_limit: {
      ttl: parseNumber(process.env.RATE_LIMIT_TTL, 60000), // 1 minute
      limit: parseNumber(process.env.RATE_LIMIT_LIMIT, 10), // 10 requests per minute
      per_user: parseNumber(process.env.RATE_LIMIT_PER_USER, 100), // 100 requests per user per hour
    },
    session: {
      secret:
        process.env.SESSION_SECRET ||
        "your-session-secret-key-change-in-production",
      max_age: parseNumber(process.env.SESSION_MAX_AGE, 24 * 60 * 60 * 1000), // 24 hours
      secure: parseBoolean(
        process.env.SESSION_SECURE,
        process.env.NODE_ENV === "production",
      ),
      http_only: true,
    },
    lockout: {
      max_attempts: parseNumber(process.env.MAX_LOGIN_ATTEMPTS, 5),
      lockout_duration: parseNumber(
        process.env.ACCOUNT_LOCKOUT_DURATION,
        15 * 60 * 1000,
      ), // 15 minutes
      reset_after: parseNumber(
        process.env.LOCKOUT_RESET_AFTER,
        24 * 60 * 60 * 1000,
      ), // 24 hours
    },
    virus_scan: {
      fail_open_on_unavailable: parseBoolean(
        process.env.CLAMAV_FAIL_OPEN,
        process.env.NODE_ENV !== "production",
      ),
    },
  };

  // OTP Configuration
  const otp: OtpConfig = {
    length: parseNumber(process.env.OTP_LENGTH, 6),
    expires_in: parseNumber(process.env.OTP_EXPIRES_IN, 5 * 60 * 1000), // 5 minutes
    max_attempts: parseNumber(process.env.MAX_OTP_ATTEMPTS, 3),
    cooldown_period: parseNumber(process.env.OTP_COOLDOWN_PERIOD, 60 * 1000), // 1 minute
    algorithms: {
      email: process.env.OTP_EMAIL_ALGORITHM || "numeric",
      sms: process.env.OTP_SMS_ALGORITHM || "numeric",
    },
  };

  // Swagger Configuration — disabled by default in production
  const swagger: SwaggerConfig = {
    enabled: parseBoolean(
      process.env.SWAGGER_ENABLED,
      app.node_env !== "production",
    ),
    title: process.env.SWAGGER_TITLE || "Wokka Server API",
    description:
      process.env.SWAGGER_DESCRIPTION || "Wokka Server API Documentation",
    version: process.env.SWAGGER_VERSION || "1.0.0",
    path: process.env.SWAGGER_PATH || "api-docs",
  };

  // Logging Configuration
  const logging: LoggingConfig = {
    level: process.env.LOG_LEVEL || "debug",
    format: process.env.LOG_FORMAT || "json",
    file_enabled: parseBoolean(process.env.LOG_FILE_ENABLED, false),
    file_path: process.env.LOG_FILE_PATH || "logs/wokka_server.log",
  };

  // Health Check Configuration
  const health: HealthConfig = {
    enabled: parseBoolean(process.env.HEALTH_CHECK_ENABLED, true),
    timeout: parseNumber(process.env.HEALTH_CHECK_TIMEOUT, 5000),
  };

  // Performance Configuration
  const performance: PerformanceConfig = {
    request_timeout: parseNumber(process.env.REQUEST_TIMEOUT, 30000),
    max_request_size: process.env.MAX_REQUEST_SIZE || "10mb",
    compression_threshold: parseNumber(process.env.COMPRESSION_THRESHOLD, 1024),
  };

  // Development Configuration
  const development: DevelopmentConfig = {
    debug_mode: parseBoolean(
      process.env.DEBUG_MODE,
      app.node_env === "development",
    ),
    pretty_print_logs: parseBoolean(
      process.env.PRETTY_PRINT_LOGS,
      app.node_env === "development",
    ),
    request_logging: parseBoolean(
      process.env.REQUEST_LOGGING,
      app.node_env === "development",
    ),
    response_logging: parseBoolean(process.env.RESPONSE_LOGGING, false),
  };

  // Cache Configuration
  const cache: CacheConfig = {
    redis: {
      uri:
        process.env.REDIS_URL ||
        process.env.REDIS_URI ||
        "redis://localhost:6379",
      password: process.env.REDIS_PASSWORD,
      db: parseNumber(process.env.REDIS_DB, 0),
      connect_timeout: parseNumber(process.env.REDIS_CONNECT_TIMEOUT, 10000),
      lazy_connect: true,
      max_retries_per_request: parseNumber(process.env.REDIS_MAX_RETRIES, 3),
      retry_delay_on_failover: parseNumber(process.env.REDIS_RETRY_DELAY, 100),
    },
    ttl: {
      session: parseNumber(process.env.CACHE_SESSION_TTL, 24 * 60 * 60), // 24 hours in seconds
      otp: parseNumber(process.env.CACHE_OTP_TTL, 5 * 60), // 5 minutes in seconds
      user_cache: parseNumber(process.env.CACHE_USER_TTL, 30 * 60), // 30 minutes in seconds
    },
  };

  // Seeding Configuration
  const seeding: SeedingConfig = {
    auto_seed: parseBoolean(process.env.AUTO_SEED, false),
    force_reseed: parseBoolean(process.env.FORCE_RESEED, false),
  };

  // Google OAuth Configuration
  const google: GoogleConfig = {
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
    calendar_callback_url:
      process.env.GOOGLE_CALENDAR_CALLBACK_URL ||
      `http://localhost:${app.port}/api/v1/google-calendar/callback`,
    gmail_callback_url:
      process.env.GOOGLE_GMAIL_CALLBACK_URL ||
      `http://localhost:${app.port}/api/v1/google-gmail/callback`,
    calendar_scopes: parseArray(process.env.GOOGLE_CALENDAR_SCOPES, [
      "https://www.googleapis.com/auth/calendar.events",
      "openid",
      "email",
    ]),
    gmail_scopes: parseArray(process.env.GOOGLE_GMAIL_SCOPES, [
      "https://www.googleapis.com/auth/gmail.modify",
      "openid",
      "email",
    ]),
    token_encryption_key:
      process.env.GOOGLE_TOKEN_ENCRYPTION_KEY || process.env.JWT_SECRET || "",
  };

  // Microsoft OAuth Configuration
  const microsoft: MicrosoftConfig = {
    client_id: process.env.MICROSOFT_CLIENT_ID || "",
    client_secret: process.env.MICROSOFT_CLIENT_SECRET || "",
    tenant_id: process.env.MICROSOFT_TENANT_ID || "common",
    outlook_callback_url:
      process.env.MICROSOFT_OUTLOOK_CALLBACK_URL ||
      `http://localhost:${app.port}/api/v1/outlook/callback`,
    outlook_scopes: parseArray(process.env.MICROSOFT_OUTLOOK_SCOPES, [
      "https://graph.microsoft.com/.default",
      "offline_access",
      "User.Read",
      "Mail.ReadWrite",
      "Mail.Send",
    ]),
    outlook_token_encryption_key:
      process.env.MICROSOFT_OUTLOOK_TOKEN_ENCRYPTION_KEY ||
      process.env.VIDEO_PROVIDER_ENCRYPTION_KEY ||
      process.env.GOOGLE_TOKEN_ENCRYPTION_KEY ||
      process.env.JWT_SECRET ||
      "",
  };

  const interview_providers: InterviewProvidersConfig = {
    microsoft_client_id: process.env.MICROSOFT_CLIENT_ID || "",
    microsoft_client_secret: process.env.MICROSOFT_CLIENT_SECRET || "",
    microsoft_callback_url:
      process.env.MICROSOFT_CALENDAR_CALLBACK_URL ||
      `http://localhost:${app.port}/api/v1/interview-providers/microsoft_teams/callback`,
    zoom_client_id: process.env.ZOOM_CLIENT_ID || "",
    zoom_client_secret: process.env.ZOOM_CLIENT_SECRET || "",
    zoom_callback_url:
      process.env.ZOOM_CALLBACK_URL ||
      `http://localhost:${app.port}/api/v1/interview-providers/zoom/callback`,
    encryption_key:
      process.env.VIDEO_PROVIDER_ENCRYPTION_KEY ||
      process.env.GOOGLE_TOKEN_ENCRYPTION_KEY ||
      process.env.JWT_SECRET ||
      "",
  };

  // Monitoring Configuration (optional)
  const monitoring: MonitoringConfig | undefined = parseBoolean(
    process.env.METRICS_ENABLED,
  )
    ? {
        metrics_enabled: true,
        prometheus_port: parseNumber(process.env.PROMETHEUS_PORT, 9090),
        jaeger_endpoint: process.env.JAEGER_ENDPOINT,
      }
    : undefined;

  // Firebase Cloud Messaging Configuration
  const firebase: FirebaseConfig = {
    project_id: process.env.FIREBASE_PROJECT_ID || "",
    private_key: (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
    client_email: process.env.FIREBASE_CLIENT_EMAIL || "",
  };

  // Resend Email Configuration
  const resend: ResendConfig = {
    api_key: process.env.RESEND_API_KEY || "",
    from_email: process.env.RESEND_FROM_EMAIL || "hello@wokka.site",
    from_name: process.env.RESEND_FROM_NAME || "Wokka",
  };

  // Flutterwave Billing Configuration
  const flutterwave: FlutterwaveConfig = {
    secret_key: process.env.FLW_SECRET_KEY || "",
    public_key: process.env.FLW_PUBLIC_KEY || "",
    base_url: process.env.FLW_BASE_URL || "https://api.flutterwave.com/v3",
    secret_hash: process.env.FLW_SECRET_HASH || "",
    webhook_url: process.env.FLW_WEBHOOK_URL || "",
    currency: process.env.FLW_CURRENCY || "NGN",
    plans: {
      starter_monthly: process.env.FLW_PLAN_ID_STARTER_MONTHLY || "",
      starter_yearly: process.env.FLW_PLAN_ID_STARTER_YEARLY || "",
      pro_monthly: process.env.FLW_PLAN_ID_PRO_MONTHLY || "",
      pro_yearly: process.env.FLW_PLAN_ID_PRO_YEARLY || "",
      enterprise_monthly: process.env.FLW_PLAN_ID_ENTERPRISE_MONTHLY || "",
      enterprise_yearly: process.env.FLW_PLAN_ID_ENTERPRISE_YEARLY || "",
    },
  };

  // Cloudflare Turnstile Configuration
  const turnstile: TurnstileConfig = {
    secret_key: process.env.TURNSTILE_SECRET_KEY || "",
    enabled:
      process.env.TURNSTILE_ENABLED === "true" &&
      !!process.env.TURNSTILE_SECRET_KEY,
    hostnames: (process.env.TURNSTILE_HOSTNAMES || "")
      .split(",")
      .map(hostname => hostname.trim().toLowerCase())
      .filter(Boolean),
    action: (process.env.TURNSTILE_ACTION || "").trim(),
  };

  const config: EnvironmentConfig = {
    app,
    jwt,
    otp,
    database,
    cloudinary,
    security,
    swagger,
    logging,
    health,
    performance,
    development,
    cache,
    monitoring,
    seeding,
    google,
    microsoft,
    interview_providers,
    resend,
    flutterwave,
    turnstile,
    firebase,
  };

  return config;
};

/**
 * Validate Configuration
 * Validates required configuration values
 */
export const validateConfiguration = (config: EnvironmentConfig): void => {
  const errors: string[] = [];

  // Validate required app settings
  if (!config.app.port || config.app.port < 1 || config.app.port > 65535) {
    errors.push("Invalid PORT: must be a number between 1 and 65535");
  }

  if (!config.database.uri) {
    errors.push("Database URI is required");
  }

  if (!config.cloudinary.cloud_name) {
    errors.push("Cloudinary name is required");
  }

  if (!config.cloudinary.api_secret) {
    errors.push("Cloudinary api secret key is required");
  }

  if (!config.cloudinary.api_key) {
    errors.push("Cloudinary api key is required");
  }

  if (
    !["development", "staging", "production", "test"].includes(
      config.app.node_env,
    )
  ) {
    errors.push(
      "Invalid NODE_ENV: must be development, staging, production, or test",
    );
  }

  // Validate JWT settings
  if (!config.jwt.secret) {
    errors.push("JWT_SECRET is required");
  }

  if (config.jwt.secret.length < 32) {
    errors.push("JWT_SECRET must be at least 32 characters long");
  }

  // Validate security settings
  if (config.security.bcrypt.salt_rounds < 10) {
    errors.push("Bcrypt salt rounds should be at least 10");
  }

  if (config.security.lockout.max_attempts < 1) {
    errors.push("Max login attempts must be at least 1");
  }

  // Validate OTP settings
  if (config.otp.length < 4 || config.otp.length > 8) {
    errors.push("OTP length must be between 4 and 8 digits");
  }

  if (config.otp.expires_in < 60000) {
    // 1 minute minimum
    errors.push("OTP expiration must be at least 1 minute");
  }

  // Validate rate limiting
  if (config.security.rate_limit.ttl < 1000) {
    errors.push("RATE_LIMIT_TTL must be at least 1000ms (1 second)");
  }

  if (config.security.rate_limit.limit < 1) {
    errors.push("RATE_LIMIT_LIMIT must be at least 1");
  }

  // Validate health check timeout
  if (config.health.timeout < 1000) {
    errors.push("HEALTH_CHECK_TIMEOUT must be at least 1000ms (1 second)");
  }

  // Validate Cache/Redis configuration
  if (config.cache.redis.db < 0 || config.cache.redis.db > 15) {
    errors.push("REDIS_DB must be between 0 and 15");
  }

  if (config.cache.redis.connect_timeout < 1000) {
    errors.push("REDIS_CONNECT_TIMEOUT must be at least 1000ms");
  }

  // Production-specific validations
  if (config.app.node_env === "production") {
    if (
      config.security.session.secret ===
      "your-session-secret-key-change-in-production"
    ) {
      errors.push("Default session secret detected in production");
    }

    if (!config.security.session.secure) {
      errors.push("Session cookies should be secure in production");
    }

    if (!config.resend.api_key) {
      errors.push("RESEND_API_KEY must be set in production");
    }

    if (!config.resend.from_email) {
      errors.push("RESEND_FROM_EMAIL must be set in production");
    }
  }

  // Validate cache TTL values
  const ttlConfigs = config.cache.ttl;
  Object.entries(ttlConfigs).forEach(([key, value]) => {
    if (value < 1) {
      errors.push(`Cache TTL ${key} must be at least 1 second`);
    }
    if (value > 86400) {
      // 24 hours
      errors.push(
        `Cache TTL ${key} should not exceed 86400 seconds (24 hours)`,
      );
    }
  });

  // Throw validation errors
  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join("\n")}`);
  }
};

/**
 * Get Configuration Summary
 * Returns a summary of the current configuration (safe for logging)
 */
export const getConfigurationSummary = (
  config: EnvironmentConfig,
): Record<string, unknown> => ({
  app: {
    name: config.app.app_name,
    version: config.app.app_version,
    environment: config.app.node_env,
    port: config.app.port,
  },
  database: {
    connected: !!config.database.uri,
    pool_size: `${config.database.min_pool_size}-${config.database.max_pool_size}`,
  },
  swagger: {
    swagger: config.swagger.enabled,
  },

  resend: {
    from_email: config.resend.from_email,
    from_name: config.resend.from_name,
  },
  cloudinary: {
    cloud_name: config.cloudinary.cloud_name,
  },

  otp: {
    length: config.otp.length,
    expires_in_minutes: Math.floor(config.otp.expires_in / 60000),
    max_attempts: config.otp.max_attempts,
  },
  cache: {
    enabled: !!config.cache.redis.uri,
    session_ttl_hours: Math.floor(config.cache.ttl.session / 3600),
    user_cache_ttl_minutes: Math.floor(config.cache.ttl.user_cache / 60),
  },
  security: {
    corsOrigins: config.security.middleware.cors_origin.length,
    compression: config.security.middleware.compression_enabled,
    helmet: config.security.middleware.helmet_enabled,
    bcrypt_rounds: config.security.bcrypt.salt_rounds,
    jwt_expires_in: config.jwt.expires_in,
    refresh_expires_in: config.jwt.refresh_expires_in,
    rate_limit_enabled: true,
    max_login_attempts: config.security.lockout.max_attempts,
  },
  monitoring: {
    metrics_enabled: config.monitoring?.metrics_enabled ?? false,
    jaeger_endpoint: config.monitoring?.jaeger_endpoint,
    healthChecks: config.health.enabled,
  },
  performance: {
    requestTimeout: config.performance.request_timeout,
    maxRequestSize: config.performance.max_request_size,
    compression_threshold: config.performance.compression_threshold,
  },
});
