import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { RequestContextUtil } from "../utils";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new StructuredLogger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, url, ip, headers } = request;
    const user_agent = headers["user-agent"] || "";
    const startTime = Date.now();

    const request_id = RequestContextUtil.getRequestId(request);
    const correlation_id = headers["x-correlation-id"] || request_id;

    this.logger.info(`Request: ${method} ${url}`, {
      ip,
      user_agent,
      request_id,
      correlation_id,
    });

    return next.handle().pipe(
      tap({
        next: () => {
          const processing_time = Date.now() - startTime;
          this.logger.info(
            `Response: ${method} ${url} ${response.statusCode}`,
            {
              processing_time_ms: processing_time,
              request_id,
            },
          );
        },
        error: (error: Error) => {
          const processing_time = Date.now() - startTime;
          this.logger.error(
            `Error: ${method} ${url} ${response.statusCode} - ${error.message}`,
            error,
            { processing_time_ms: processing_time, request_id },
          );
        },
      }),
    );
  }
}
