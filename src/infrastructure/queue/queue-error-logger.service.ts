import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName } from "@/common";
import {
  isTransientRedisError,
  redisErrorCode,
} from "@/common/utils/redis-error.util";

/**
 * Attaches an `error` handler to every BullMQ Queue registered in QueueModule
 * so that transient Redis connection failures (pooler briefly unreachable,
 * connection timeouts while ioredis retries) do not fall through to BullMQ's
 * `QueueBase.emit`, which prints a raw unformatted `console.error` stack trace.
 * Queues are independent of the processors handled by `BaseQueueProcessor`; the
 * EVENTS queue (registered outside this module) is handled in `EventBus`.
 *
 * Handlers are attached in the constructor (not onModuleInit) because queues
 * begin connecting during dependency injection — long before the module init
 * hooks run — so an `onModuleInit` listener lets the first connect timeout
 * slip through unhandled.
 */
@Injectable()
export class QueueErrorLoggerService {
  private readonly logger = new StructuredLogger(QueueErrorLoggerService.name);

  constructor(
    @InjectQueue(QueueName.FILE_UPLOAD)
    private readonly fileUploadQueue: Queue,
    @InjectQueue(QueueName.INTERVIEW_REMINDERS)
    private readonly interviewReminderQueue: Queue,
    @InjectQueue(QueueName.JOB_EXPIRY)
    private readonly jobExpiryQueue: Queue,
    @InjectQueue(QueueName.TRIAL_DOWNGRADE)
    private readonly trialDowngradeQueue: Queue,
    @InjectQueue(QueueName.ANALYTICS)
    private readonly analyticsQueue: Queue,
    @InjectQueue(QueueName.SUBSCRIPTION_REMINDERS)
    private readonly subscriptionReminderQueue: Queue,
  ) {
    this.attach(
      [
        { name: QueueName.FILE_UPLOAD, queue: this.fileUploadQueue },
        {
          name: QueueName.INTERVIEW_REMINDERS,
          queue: this.interviewReminderQueue,
        },
        { name: QueueName.JOB_EXPIRY, queue: this.jobExpiryQueue },
        { name: QueueName.TRIAL_DOWNGRADE, queue: this.trialDowngradeQueue },
        { name: QueueName.ANALYTICS, queue: this.analyticsQueue },
        {
          name: QueueName.SUBSCRIPTION_REMINDERS,
          queue: this.subscriptionReminderQueue,
        },
      ],
      this.logger,
    );
  }

  private attach(
    queues: Array<{ name: string; queue: Queue }>,
    logger: StructuredLogger,
  ): void {
    for (const { name, queue } of queues) {
      queue.on("error", error => {
        const err = error instanceof Error ? error : new Error(String(error));
        if (isTransientRedisError(err)) {
          logger.debug("Queue connection transient error (retrying)", {
            queue: name,
            code: redisErrorCode(err),
            message: err.message,
          });
          return;
        }
        logger.error("Queue connection error", err, { queue: name });
      });
    }
  }
}
