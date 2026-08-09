export type HealthStatus = "healthy" | "unhealthy";

export interface HealthCheckResult {
  status: HealthStatus;
  latency_ms?: number;
  error?: string;
  details?: Record<string, unknown>;
}

export interface HealthMemory {
  rss: number;
  heapTotal: number;
  heapUsed: number;
  external: number;
}

export interface LivenessData {
  status: "ok";
  timestamp: string;
  uptime: number;
}

export interface ReadinessData {
  status: "ready";
  timestamp: string;
  checks: Record<string, HealthCheckResult>;
}

export interface HealthCheckData {
  status: HealthStatus;
  timestamp: string;
  uptime: number;
  checks: Record<string, HealthCheckResult>;
  memory: HealthMemory;
}
