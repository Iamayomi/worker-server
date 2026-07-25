import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";

/**
 * HTTP exception filter that normalizes Nest HttpException responses
 * into a consistent JSON payload.
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new StructuredLogger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus();
    const responseObj = exception.getResponse();

    if (status >= 500) {
      this.logger.error(`HTTP ${status} error`, exception.stack);
    }

    const body = this.normalizeResponse(responseObj);
    const requestId = this.getRequestId(request);
    const path = request?.originalUrl ?? request?.url ?? "";

    response.status(status).json({
      success: false,
      ...body,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path,
      requestId,
    });
  }

  /**
   * Normalize an HttpException response into a plain object.
   */
  private normalizeResponse(
    response: string | object | undefined,
  ): Record<string, unknown> {
    if (typeof response === "string") {
      return { message: response };
    }

    if (response && typeof response === "object") {
      return response as Record<string, unknown>;
    }

    return { message: "Request failed" };
  }

  /**
   * Extract request ID from HTTP headers if present.
   */
  private getRequestId(request?: Request): string | undefined {
    const header = request?.headers?.["x-request-id"];
    if (!header) return undefined;
    return Array.isArray(header) ? header[0] : header;
  }
}
