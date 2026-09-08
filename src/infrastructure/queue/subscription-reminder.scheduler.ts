import { Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { JobName, QueueName } from "@/common";

@Injectable()
export class SubscriptionReminderScheduler implements OnApplicationBootstrap {
  constructor(@InjectQueue(QueueName.SUBSCRIPTION_REMINDERS) private readonly queue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.upsertJobScheduler(
      "subscription-renewal-reminders-daily",
      { pattern: "0 9 * * *" },
      { name: JobName.SEND_SUBSCRIPTION_RENEWAL_REMINDERS, data: {} },
    );
  }
}
