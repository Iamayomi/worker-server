import { Injectable } from "@nestjs/common";
import { RequestMetricsService } from "../request-metrics.service";
import { RecordRequestMetricInput } from "../interface/metrics.interface";

@Injectable()
export class RecordRequestMetricUseCase {
  constructor(private readonly requestMetricsStore: RequestMetricsService) {}

  execute(data: RecordRequestMetricInput): void {
    this.requestMetricsStore.record(
      data.method,
      data.path,
      data.status_code,
      data.latency_ms,
    );
  }
}
