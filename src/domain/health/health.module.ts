import { Module } from "@nestjs/common";
import { CacheModule } from "@/infrastructure/cache/cache.module";
import { QueueModule } from "@/infrastructure/queue/queue.module";
import { LivenessCheckUseCase } from "./use-cases/liveness-check.usecase";
import { ReadinessCheckUseCase } from "./use-cases/readiness-check.usecase";
import { HealthCheckUseCase } from "./use-cases/health-check.usecase";

const useCases = [
  LivenessCheckUseCase,
  ReadinessCheckUseCase,
  HealthCheckUseCase,
];

@Module({
  imports: [CacheModule, QueueModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class HealthModule {}
