import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { Public } from "@/common/decorators/auth.decorator";
import { Roles } from "@/common/decorators/roles.decorator";
import { UserRole } from "@/common";
import { BearerTokenGuard } from "@/infrastructure/auth/guards/bearer-token.guard";
import { RolesGuard } from "@/infrastructure/auth/guards/roles.guard";
import { LivenessCheckUseCase } from "@/domain/health/use-cases/liveness-check.usecase";
import { ReadinessCheckUseCase } from "@/domain/health/use-cases/readiness-check.usecase";
import { HealthCheckUseCase } from "@/domain/health/use-cases/health-check.usecase";
import { GetSystemMetricsUseCase } from "@/domain/metrics/use-cases/get-system-metrics.usecase";

@ApiTags("Health")
@Controller("health")
export class HealthController {
  constructor(
    private readonly livenessCheckUseCase: LivenessCheckUseCase,
    private readonly readinessCheckUseCase: ReadinessCheckUseCase,
    private readonly healthCheckUseCase: HealthCheckUseCase,
    private readonly getSystemMetricsUseCase: GetSystemMetricsUseCase,
  ) {}
  /**
   * Liveness probe — returns 200 as long as the process is running.
   * Used by orchestrators (Kubernetes, Docker) to restart dead processes.
   */
  @Get("live")
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Liveness probe",
    description:
      "Returns 200 as long as the process is alive. Does not check any dependencies.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Process is alive",
  })
  live() {
    return this.livenessCheckUseCase.execute();
  }

  /**
   * Readiness probe — verifies critical dependencies (database, Redis, queue)
   * before routing traffic. Returns 503 when the service is not ready.
   */
  @Get("ready")
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Readiness probe",
    description:
      "Checks database, Redis and queue connectivity. Returns 503 when any critical dependency is unavailable.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Service is ready to accept traffic",
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: "Service is not ready",
  })
  ready() {
    return this.readinessCheckUseCase.execute();
  }

  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Health check",
    description:
      "Returns detailed health status of the application and its dependencies including memory usage.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Application is healthy",
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: "Application is unhealthy",
  })
  check() {
    return this.healthCheckUseCase.execute();
  }

  /**
   * System metrics — rolling request analytics (counts, failures, latencies)
   * aggregated in-memory over the last 15 minutes. Admin only.
   */
  @Get("metrics")
  @UseGuards(BearerTokenGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "System metrics",
    description:
      "Returns in-memory rolling request metrics (request counts, failures, latency percentiles) per route over the last 15 minutes. Restricted to administrators.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "System metrics retrieved",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "Missing or invalid token",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Insufficient role",
  })
  metrics() {
    return this.getSystemMetricsUseCase.execute();
  }
}
