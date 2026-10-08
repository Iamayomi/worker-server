import { OnWorkerEvent, WorkerHost } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  isTransientRedisError,
  redisErrorCode,
} from "@/common/utils/redis-error.util";

/**
 * Shared base for BullMQ processors that stops transient Redis connection
 * failures (pooler briefly unreachable, connection timeouts while reconnecting)
 * from bubbling up to BullMQ's `QueueBase.emit`, which otherwise dumps a raw
 * unformatted `console.error` stack trace at boot. Real, non-transient processor
 * errors are still logged at ERROR severity.
 */
export abstract class BaseQueueProcessor extends WorkerHost {
  private readonly queueErrorLogger = new StructuredLogger(
    "QueueWorkerConnection",
  );

  @OnWorkerEvent("error")
  onWorkerError(error: Error): void {
    if (isTransientRedisError(error)) {
      this.queueErrorLogger.debug(
        "Queue processor transient connection error",
        {
          code: redisErrorCode(error),
          message: error.message,
        },
      );
      return;
    }
    this.queueErrorLogger.error("Queue processor error", error);
  }
}
