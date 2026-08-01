import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName } from "@/common";
import { EventBus, SerializedEvent } from "./event-bus";

@Processor(QueueName.EVENTS)
export class EventProcessor extends WorkerHost {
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
