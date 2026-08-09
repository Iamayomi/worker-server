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
  HealthCheckResult,
  ReadinessData,
} from "@/domain/health/interface/health.interface";

@Injectable()
export class ReadinessCheckUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly redisCacheService: RedisCacheService,
    private readonly queueService: QueueService,
  ) {}

  async execute(): Promise<IApiResponse<ReadinessData>> {
    const [database, redis, queue] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkQueue(),
    ]);

    const checks = { database, redis, queue };
    const ready = Object.values(checks).every(
      check => check.status === "healthy",
    );

    if (!ready) {
      return ResponseBuilder.error(
        createServiceUnavailableError("Service is not ready to accept traffic"),
      );
    }

    return ResponseBuilder.success(
      {
        status: "ready",
        timestamp: new Date().toISOString(),
        checks,
      },
      "Service is ready to accept traffic",
    );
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
