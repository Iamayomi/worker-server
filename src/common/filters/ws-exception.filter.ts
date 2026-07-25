import { StructuredLogger } from "@/common/logging/structured-logger";
import { ExceptionFilter, Catch, ArgumentsHost, Logger } from "@nestjs/common";
import { WsException } from "@nestjs/websockets";
import type { Socket } from "socket.io";

/**
 * WebSocket exception filter that emits a standard error payload
 * to the socket client.
 */
@Catch()
export class WsExceptionFilter implements ExceptionFilter {
  private static readonly WS_EXCEPTION_EVENT = "exception";
  private readonly logger = new StructuredLogger(WsExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const client = host.switchToWs().getClient<Socket>();
    const payload = this.buildPayload(exception, client);

    // Only log non-WsException errors to reduce noise for expected flow control.
    if (!(exception instanceof WsException)) {
      this.logger.error(
        `WebSocket error: ${exception instanceof Error ? exception.message : "Unknown error"}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    if (client?.emit) {
      client.emit(WsExceptionFilter.WS_EXCEPTION_EVENT, payload);
      return;
    }

    this.logger.error(
      "WebSocket client does not support emit() for exception payloads",
      exception instanceof Error ? exception.stack : undefined,
    );
  }

  /**
   * Build a WS-safe error payload with useful metadata.
   */
  private buildPayload(
    exception: unknown,
    client?: Socket,
  ): Record<string, unknown> {
    const base = {
      status: "error",
      timestamp: new Date().toISOString(),
      socketId: client?.id,
      namespace: client?.nsp?.name,
      requestId: this.getRequestId(client),
    };

    if (exception instanceof WsException) {
      const error = exception.getError();
      if (typeof error === "string") {
        return { ...base, message: error };
      }
      if (error && typeof error === "object") {
        const payload: Record<string, unknown> = {
          ...base,
          ...(error as Record<string, unknown>),
        };
        if (!("message" in payload)) {
          payload.message = "WebSocket error";
        }
        return payload;
      }
      return { ...base, message: "WebSocket error" };
    }

    if (exception instanceof Error) {
      return { ...base, message: exception.message };
    }

    return { ...base, message: "Internal server error" };
  }

  /**
   * Extract request ID from WS handshake headers or query if present.
   */
  private getRequestId(client?: Socket): string | undefined {
    if (!client) return undefined;
    const header = client.handshake?.headers?.["x-request-id"];
    if (Array.isArray(header)) return header[0];
    if (typeof header === "string") return header;

    const queryValue =
      client.handshake?.query?.requestId ?? client.handshake?.query?.request_id;

    if (Array.isArray(queryValue)) return queryValue[0];
    if (typeof queryValue === "string") return queryValue;

    return undefined;
  }
}
