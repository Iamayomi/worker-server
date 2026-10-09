import { Processor } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { QueueName } from "@/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { BillingEventPublisher } from "@/infrastructure/events/publishers/billing.publisher";
import { BaseQueueProcessor } from "../base-queue.processor";

export interface SubscriptionReminderJobData {
  triggeredBy: string;
}

/**
 * SubscriptionReminderProcessor
 * Emails subscribers whose subscription renews within the next 3 days.
 * Run off the hot request path via a BullMQ repeatable job scheduled daily.
 * Side effects (email + in-app) are dispatched through the event-bus.
 */
@Processor(QueueName.SUBSCRIPTION_REMINDERS)
export class SubscriptionReminderProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(
    SubscriptionReminderProcessor.name,
  );

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly billingPublisher: BillingEventPublisher,
  ) {
    super();
  }

  async process(job: Job<SubscriptionReminderJobData>): Promise<void> {
    try {
      const from = new Date();
      const to = new Date(from.getTime() + 3 * 24 * 60 * 60 * 1000);
      const due = await this.subscriptionRepo.findRenewalsDue(from, to);

      if (due.length === 0) return;

      await Promise.all(
        due.map((item) =>
          this.billingPublisher.subscriptionRenewalReminder({
            userId: item.userId,
            email: item.email,
            plan: item.plan,
            renewalDate: item.dueDate.toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
            }),
          }),
        ),
      );

      this.logger.info("Dispatched subscription renewal reminders", {
        jobId: job.id,
        recipients: due.length,
      });
    } catch (error) {
      this.logger.error(
        "Subscription reminder background job failed",
        error instanceof Error ? error : new Error("Unknown error"),
      );
      throw error;
    }
  }
}
