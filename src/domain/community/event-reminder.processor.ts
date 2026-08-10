import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";
import { SendEventRemindersUseCase } from "./use-cases/send-event-reminders.usecase";

@Processor(QueueName.EVENTS)
export class EventReminderProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger(EventReminderProcessor.name);

  constructor(private readonly sendEventReminders: SendEventRemindersUseCase) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name !== (JobName.SEND_COMMUNITY_EVENT_REMINDERS as string)) return;

    this.logger.debug("Processing community event reminders job", {
      job_id: job.id,
    });

    const result = await this.sendEventReminders.execute();

    if (!result.success) {
      throw new Error(result.error?.message ?? "Event reminder send failed");
    }

    this.logger.debug("Community event reminders job completed", {
      job_id: job.id,
      eventsChecked: result.data?.eventsChecked,
      remindersSent: result.data?.remindersSent,
    });
  }
}
