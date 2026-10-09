import { Processor } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName } from "@/common";
import { EventBus, SerializedEvent } from "./event-bus";
import { BaseQueueProcessor } from "@/infrastructure/queue/base-queue.processor";

@Processor(QueueName.EVENTS, {
  concurrency: 25,
})
export class EventProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(EventProcessor.name);

  constructor(private readonly eventBus: EventBus) {
    super();
  }

  async process(job: Job<SerializedEvent>): Promise<void> {
    this.logger.debug("Processing event job", {
      job_id: job.id,
      event_name: job.data.eventName,
    });

    await this.eventBus.dispatch(job.data);
  }
}
