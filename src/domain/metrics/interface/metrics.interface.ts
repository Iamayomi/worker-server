export interface RecordRequestMetricInput {
  method: string;
  path: string;
  status_code: number;
  latency_ms: number;
}

export interface RouteMetricEntry {
  method: string;
  path: string;
  requests: number;
  failures: number;
  error_rate: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  max_latency_ms: number;
}

export interface MetricsTimelineEntry {
  timestamp: string;
  requests: number;
  failures: number;
  avg_latency_ms: number;
}

export interface SystemMetricsData {
  window_seconds: number;
  collected_at: string;
  totals: {
    requests: number;
    failures: number;
    error_rate: number;
    success_rate: number;
    avg_latency_ms: number;
    requests_per_minute: number;
  };
  routes: RouteMetricEntry[];
  timeline: MetricsTimelineEntry[];
}
