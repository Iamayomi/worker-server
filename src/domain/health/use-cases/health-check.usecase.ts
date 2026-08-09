import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import {
  ResponseBuilder,
  createServiceUnavailableError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { RedisCacheService } from "@/infrastructure/cache/redis-cache.service";
import { QueueService } from "@/infrastructure/queue/queue.service";
import {
  HealthCheckData,
  HealthCheckResult,
} from "@/domain/health/interface/health.interface";

@Injectable()
export class HealthCheckUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly redisCacheService: RedisCacheService,
    private readonly queueService: QueueService,
  ) {}

  async execute(): Promise<IApiResponse<HealthCheckData>> {
    const [database, redis, queue] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkQueue(),
    ]);

    const checks = { database, redis, queue };
    const healthy = Object.values(checks).every(
      check => check.status === "healthy",
    );

    const memoryUsage = process.memoryUsage();
    const data: HealthCheckData = {
      status: healthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks,
      memory: {
        rss: memoryUsage.rss,
        heapTotal: memoryUsage.heapTotal,
        heapUsed: memoryUsage.heapUsed,
        external: memoryUsage.external,
      },
    };

    if (!healthy) {
      return ResponseBuilder.error(
        createServiceUnavailableError("Application is unhealthy"),
        undefined,
        data,
      );
    }

    return ResponseBuilder.success(data, "Application is healthy");
  }

  private async checkDatabase(): Promise<HealthCheckResult> {
    try {
      const startedAt = Date.now();
      await this.dataSource.query("SELECT 1");
      return {
        status: "healthy",
        latency_ms: Date.now() - startedAt,
      };
    } catch (error) {
      return {
        status: "unhealthy",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async checkRedis(): Promise<HealthCheckResult> {
    try {
      const latencyMs = await this.redisCacheService.ping();
      return { status: "healthy", latency_ms: latencyMs };
    } catch (error) {
      return {
        status: "unhealthy",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async checkQueue(): Promise<HealthCheckResult> {
    return this.queueService.checkHealth();
  }
}
