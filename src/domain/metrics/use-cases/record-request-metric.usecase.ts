import { Injectable } from "@nestjs/common";
import { RequestMetricsPolicy } from "../policies/request-metrics-policy";
import { RecordRequestMetricInput } from "../interface/metrics.interface";

@Injectable()
export class RecordRequestMetricUseCase {
  constructor(private readonly requestMetricsStore: RequestMetricsPolicy) {}

  execute(data: RecordRequestMetricInput): void {
    this.requestMetricsStore.record(
      data.method,
      data.path,
      data.status_code,
      data.latency_ms,
    );
  }
}
