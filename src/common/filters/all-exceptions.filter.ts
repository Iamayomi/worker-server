import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  Catch,
  ArgumentsHost,
  ExceptionFilter,
  HttpStatus,
} from "@nestjs/common";
import { Request, Response } from "express";

/**
 * Catch-all exception filter for unhandled errors. Ensures unknown
 * exceptions return a consistent, safe JSON payload (status 500) instead of
 * leaking the framework default error body.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new StructuredLogger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = HttpStatus.INTERNAL_SERVER_ERROR;
    const requestId = this.getRequestId(request);
    const path = request?.originalUrl ?? request?.url ?? "";

    this.logger.error("Unhandled exception", exception);

    response.status(status).json({
      success: false,
      message: "Internal Server Error",
      statusCode: status,
      timestamp: new Date().toISOString(),
      path,
      requestId,
    });
  }

  private getRequestId(request?: Request): string | undefined {
    const header = request?.headers?.["x-request-id"];
    if (!header) return undefined;
    return Array.isArray(header) ? header[0] : header;
  }
}
