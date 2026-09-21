import { Module } from "@nestjs/common";
import { RequestMetricsPolicy } from "./policies/request-metrics-policy";
import { RecordRequestMetricUseCase } from "./use-cases/record-request-metric.usecase";
import { GetSystemMetricsUseCase } from "./use-cases/get-system-metrics.usecase";

const useCases = [RecordRequestMetricUseCase, GetSystemMetricsUseCase];

@Module({
  providers: [RequestMetricsPolicy, ...useCases],
  exports: [RequestMetricsPolicy, ...useCases],
})
export class MetricsModule {}
