import { Injectable } from "@nestjs/common";
import {
  MetricsTimelineEntry,
  RouteMetricEntry,
  SystemMetricsData,
} from "./interface/metrics.interface";

const BUCKET_MS = 30_000;
const WINDOW_BUCKETS = 30;
const MAX_SAMPLES_PER_ROUTE = 200;

interface RouteAggregate {
  method: string;
  path: string;
  requests: number;
  failures: number;
  latencySumMs: number;
  latencySamplesMs: number[];
  maxLatencyMs: number;
}

interface MetricsBucket {
  startedAt: number;
  routes: Map<string, RouteAggregate>;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1);
  return sorted[index];
}

@Injectable()
export class RequestMetricsService {
  private readonly buckets: MetricsBucket[] = [];

  record(method: string, path: string, statusCode: number, latencyMs: number) {
    const now = Date.now();
    const bucketStart = Math.floor(now / BUCKET_MS) * BUCKET_MS;

    let bucket = this.buckets.find(b => b.startedAt === bucketStart);
    if (!bucket) {
      bucket = { startedAt: bucketStart, routes: new Map() };
      this.buckets.push(bucket);
    }

    const key = `${method} ${path}`;
    let agg = bucket.routes.get(key);
    if (!agg) {
      agg = {
        method,
        path,
        requests: 0,
        failures: 0,
        latencySumMs: 0,
        latencySamplesMs: [],
        maxLatencyMs: 0,
      };
      bucket.routes.set(key, agg);
    }

    agg.requests += 1;
    if (statusCode >= 400) agg.failures += 1;
    agg.latencySumMs += latencyMs;
    agg.maxLatencyMs = Math.max(agg.maxLatencyMs, latencyMs);
    agg.latencySamplesMs.push(latencyMs);
    if (agg.latencySamplesMs.length > MAX_SAMPLES_PER_ROUTE) {
      agg.latencySamplesMs.shift();
    }

    this.prune(now);
  }

  snapshot(): SystemMetricsData {
    const now = Date.now();
    this.prune(now);

    const cutoff = now - WINDOW_BUCKETS * BUCKET_MS;
    const routes = new Map<string, RouteAggregate>();

    for (const bucket of this.buckets) {
      if (bucket.startedAt < cutoff) continue;
      for (const [key, agg] of bucket.routes) {
        const merged = routes.get(key);
        if (merged) {
          merged.requests += agg.requests;
          merged.failures += agg.failures;
          merged.latencySumMs += agg.latencySumMs;
          merged.maxLatencyMs = Math.max(merged.maxLatencyMs, agg.maxLatencyMs);
          merged.latencySamplesMs.push(...agg.latencySamplesMs);
          if (merged.latencySamplesMs.length > MAX_SAMPLES_PER_ROUTE) {
            merged.latencySamplesMs.splice(
              0,
              merged.latencySamplesMs.length - MAX_SAMPLES_PER_ROUTE,
            );
          }
        } else {
          routes.set(key, {
            ...agg,
            latencySamplesMs: [...agg.latencySamplesMs],
          });
        }
      }
    }

    let requests = 0;
    let failures = 0;
    let latencySumMs = 0;

    const routeEntries: RouteMetricEntry[] = [...routes.values()]
      .map(agg => {
        const sorted = [...agg.latencySamplesMs].sort((a, b) => a - b);
        requests += agg.requests;
        failures += agg.failures;
        latencySumMs += agg.latencySumMs;
        return {
          method: agg.method,
          path: agg.path,
          requests: agg.requests,
          failures: agg.failures,
          error_rate: agg.requests > 0 ? agg.failures / agg.requests : 0,
          avg_latency_ms:
            agg.requests > 0 ? agg.latencySumMs / agg.requests : 0,
          p95_latency_ms: percentile(sorted, 0.95),
          max_latency_ms: agg.maxLatencyMs,
        };
      })
      .sort((a, b) => b.requests - a.requests);

    const timeline: MetricsTimelineEntry[] = this.buckets
      .filter(b => b.startedAt >= cutoff)
      .sort((a, b) => a.startedAt - b.startedAt)
      .map(bucket => {
        let bucketRequests = 0;
        let bucketFailures = 0;
        let bucketLatencySumMs = 0;
        for (const agg of bucket.routes.values()) {
          bucketRequests += agg.requests;
          bucketFailures += agg.failures;
          bucketLatencySumMs += agg.latencySumMs;
        }
        return {
          timestamp: new Date(bucket.startedAt).toISOString(),
          requests: bucketRequests,
          failures: bucketFailures,
          avg_latency_ms:
            bucketRequests > 0 ? bucketLatencySumMs / bucketRequests : 0,
        };
      });

    return {
      window_seconds: WINDOW_BUCKETS * (BUCKET_MS / 1000),
      collected_at: new Date(now).toISOString(),
      totals: {
        requests,
        failures,
        error_rate: requests > 0 ? failures / requests : 0,
        success_rate: requests > 0 ? (requests - failures) / requests : 1,
        avg_latency_ms: requests > 0 ? latencySumMs / requests : 0,
        requests_per_minute:
          (requests / (WINDOW_BUCKETS * (BUCKET_MS / 1000))) * 60,
      },
      routes: routeEntries,
      timeline,
    };
  }

  private prune(now: number) {
    const cutoff = now - WINDOW_BUCKETS * BUCKET_MS;
    for (let i = this.buckets.length - 1; i >= 0; i--) {
      if (this.buckets[i].startedAt < cutoff) {
        this.buckets.splice(i, 1);
      }
    }
  }
}
