/**
 * Worker - OPTIMIZED POSTGRESQL CONFIGURATION
 *
 * Production-ready PostgreSQL configuration for TypeORM
 */

import { TypeOrmModuleOptions } from "@nestjs/typeorm";
import { ConfigService } from "@nestjs/config";
import { DataSourceOptions } from "typeorm";
import { DatabaseConfig, AppConfig } from "../../config/config.types";

/**
 * Creates optimized TypeORM configuration from ConfigService
 */
export const createTypeOrmOptions = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const dbConfig = configService.get<DatabaseConfig>("database");
  const appConfig = configService.get<AppConfig>("app");

  const nodeEnv = appConfig?.node_env?.toLowerCase() || "production";
  const isLocalDevelopment = nodeEnv === "development" || nodeEnv === "local";

  if (!dbConfig) {
    throw new Error("Database configuration not found");
  }

  const config: TypeOrmModuleOptions = {
    type: "postgres",
    url: dbConfig.uri,

    // Entity and migration management
    entities: [__dirname + "/../**/*.entity{.ts,.js}"],
    synchronize: isLocalDevelopment,
    migrationsRun: !isLocalDevelopment,
    migrations: [__dirname + "/../../../migrations/*{.ts,.js}"],

    // PostgreSQL connection pool options
    extra: {
      max: dbConfig.max_pool_size || 20,
      min: dbConfig.min_pool_size || 2,
      idleTimeoutMillis: dbConfig.idle_timeout_ms || 30000,
      connectionTimeoutMillis: dbConfig.connect_timeout_ms || 10000,
      statement_timeout: 30000,
      query_timeout: 30000,
      idle_in_transaction_session_timeout: 15000,
    },

    // Performance optimizations
    logging: isLocalDevelopment ? ["error", "warn"] : false,
    logger: "advanced-console",
    maxQueryExecutionTime: isLocalDevelopment ? 5000 : 10000,

    // Connection behavior
    retryAttempts: 10,
    retryDelay: 3000,

    // Disable auto-loading
    autoLoadEntities: false,

    // Disable query caching
    cache: false,

    // Schema management
    dropSchema: false,
  };

  return config;
};

/**
 * DataSource options for TypeORM CLI migrations
 */
export const dataSourceOptions: DataSourceOptions = {
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "password123",
  database: process.env.DB_NAME || "worker_db",
  entities: [__dirname + "/../**/*.entity{.ts,.js}"],
  migrations: [__dirname + "/../../../migrations/*{.ts,.js}"],
  synchronize: false,
};
