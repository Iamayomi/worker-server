import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { RecordRequestMetricUseCase } from "@/domain/metrics/use-cases/record-request-metric.usecase";

const EXCLUDED_PATHS = ["/health/metrics", "/swagger"];

@Injectable()
export class RequestMetricsInterceptor implements NestInterceptor {
  constructor(
    private readonly recordRequestMetricUseCase: RecordRequestMetricUseCase,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const startedAt = Date.now();

    const path: string =
      typeof request.route?.path === "string" && request.route.path.length > 0
        ? request.route.path
        : (request.originalUrl?.split("?")[0] ?? request.url);

    if (EXCLUDED_PATHS.some(p => path.startsWith(p))) {
      return next.handle();
    }

    return next.handle().pipe(
      tap({
        next: () => {
          this.recordRequestMetricUseCase.execute({
            method: request.method,
            path,
            status_code: response.statusCode,
            latency_ms: Date.now() - startedAt,
          });
        },
        error: (error: Error & { status?: number }) => {
          this.recordRequestMetricUseCase.execute({
            method: request.method,
            path,
            status_code: error?.status ?? 500,
            latency_ms: Date.now() - startedAt,
          });
        },
      }),
    );
  }
}
