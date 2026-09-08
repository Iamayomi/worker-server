import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { QueueName } from "@/common";
import { SendRenewalRemindersUsecase } from "@/domain/billing/use-cases/send-renewal-reminders.usecase";

@Processor(QueueName.SUBSCRIPTION_REMINDERS)
export class SubscriptionReminderProcessor extends WorkerHost {
  constructor(private readonly sendRenewalReminders: SendRenewalRemindersUsecase) {
    super();
  }

  async process(_job: Job): Promise<void> {
    await this.sendRenewalReminders.execute();
  }
}
