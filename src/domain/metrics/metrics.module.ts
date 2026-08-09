import { Module } from "@nestjs/common";
import { RequestMetricsService } from "./request-metrics.service";
import { RecordRequestMetricUseCase } from "./use-cases/record-request-metric.usecase";
import { GetSystemMetricsUseCase } from "./use-cases/get-system-metrics.usecase";

const useCases = [RecordRequestMetricUseCase, GetSystemMetricsUseCase];

@Module({
  providers: [RequestMetricsService, ...useCases],
  exports: [RequestMetricsService, ...useCases],
})
export class MetricsModule {}
