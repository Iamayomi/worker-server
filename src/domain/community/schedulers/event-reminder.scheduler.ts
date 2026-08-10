import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";

const EVERY_15_MINUTES = "*/15 * * * *";
const SCHEDULER_ID = "community-event-reminders";

@Injectable()
export class EventReminderScheduler implements OnModuleInit {
  private readonly logger = new StructuredLogger(EventReminderScheduler.name);

  constructor(@InjectQueue(QueueName.EVENTS) private readonly queue: Queue) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.queue.upsertJobScheduler(
        SCHEDULER_ID,
        { pattern: EVERY_15_MINUTES },
        { name: JobName.SEND_COMMUNITY_EVENT_REMINDERS, data: {} },
      );
      this.logger.info("Community event reminder scheduler registered", {
        pattern: EVERY_15_MINUTES,
      });
    } catch (error) {
      this.logger.error(
        "Failed to register community event reminder scheduler",
        error,
      );
    }
  }
}
