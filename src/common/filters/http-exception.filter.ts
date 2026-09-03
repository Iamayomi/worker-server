import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";

/**
 * Global exception filter that normalizes both HttpException and
 * unhandled exceptions into a consistent JSON payload.
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new StructuredLogger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let errorBody: Record<string, unknown>;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const responseObj = exception.getResponse();
      errorBody = this.normalizeResponse(responseObj);
      if (status >= 500) {
        this.logger.error(`HTTP ${status} error`, exception.stack);
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      errorBody = { message: "Internal Server Error" };
      this.logger.error("Unhandled exception", exception);
    }

    const requestId = this.getRequestId(request);
    const path = request?.originalUrl ?? request?.url ?? "";

    response.status(status).json({
      success: false,
      ...errorBody,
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

  private getErrorCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return "BAD_REQUEST";
      case HttpStatus.UNAUTHORIZED:
        return "UNAUTHORIZED";
      case HttpStatus.FORBIDDEN:
        return "FORBIDDEN";
      case HttpStatus.NOT_FOUND:
        return "NOT_FOUND";
      case HttpStatus.CONFLICT:
        return "CONFLICT";
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return "VALIDATION_ERROR";
      case HttpStatus.TOO_MANY_REQUESTS:
        return "RATE_LIMIT_EXCEEDED";
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return "INTERNAL_SERVER_ERROR";
      case HttpStatus.SERVICE_UNAVAILABLE:
        return "SERVICE_UNAVAILABLE";
      default:
        return "HTTP_ERROR";
    }
  }

  private extractHeaderValue(
    headerValue: string | string[] | undefined,
  ): string | undefined {
    if (!headerValue) return undefined;
    return Array.isArray(headerValue) ? headerValue[0] : headerValue;
  }
}
