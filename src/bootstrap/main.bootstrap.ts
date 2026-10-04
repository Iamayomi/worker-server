import {
  Global,
  Logger,
  Module,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EnvironmentConfig } from "../config";

/**
 * Main Bootstrap Module
 * Lightweight bootstrap for Wokka Server API
 */
@Global()
@Module({
  providers: [
    {
      provide: ConfigService,
      useClass: ConfigService,
    },
  ],
  exports: [ConfigService],
})
export class MainBootstrapModule implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MainBootstrapModule.name);

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig, true>,
  ) {}

  /**
   * Module initialization
   */
  async onModuleInit(): Promise<void> {
    this.logger.log("Initializing Wokka Server API...");

    try {
      this.initializeConfiguration();
      this.logger.log(
        "Wokka Server API initialization completed successfully",
      );
      await Promise.resolve();
    } catch (error) {
      this.logger.error("Wokka Server API initialization failed:", error);
      throw error;
    }
  }

  /**
   * Module destruction
   */
  onModuleDestroy(): void {
    this.logger.log("Shutting down Wokka Server API...");
    this.logger.log("Wokka Server API shutdown completed successfully");
  }

  /**
   * Initialize application configuration
   */
  private initializeConfiguration(): void {
    this.logger.log("Initializing configuration...");

    const port = process.env.PORT || 3000;
    const nodeEnv = process.env.NODE_ENV || "development";

    this.logger.log(`Wokka Server API...`);
    this.logger.log(`🌍 Environment: ${nodeEnv}`);
    this.logger.log(`🔌 Port: ${port}`);
  }

  /**
   * Get application startup summary
   */
  getStartupSummary(): {
    // service: string;
    environment: string;
    port: number;
  } {
    const port = Number(process.env.PORT) || 3000;
    const nodeEnv = process.env.NODE_ENV || "development";

    return {
      // service: "",
      environment: nodeEnv,
      port,
    };
  }
}
