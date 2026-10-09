import { Processor } from "@nestjs/bullmq";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { Job } from "bullmq";
import { QueueName } from "@/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { BillingEventPublisher } from "@/infrastructure/events/publishers/billing.publisher";
import { BaseQueueProcessor } from "../base-queue.processor";

export interface TrialDowngradeJobData {
  triggeredBy: string;
}

/**
 * TrialDowngradeProcessor
 * Periodically downgrades subscription trials whose 14-day window has elapsed
 * to the FREE plan. Run off the hot request path via a BullMQ repeatable job.
 * Idempotent: expired trials already downgraded are simply not re-selected.
 * Notifies each affected user via the event-bus (email + in-app).
 */
@Processor(QueueName.TRIAL_DOWNGRADE)
export class TrialDowngradeProcessor extends BaseQueueProcessor {
  private readonly logger = new StructuredLogger(TrialDowngradeProcessor.name);

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly userRepo: UserRepository,
    private readonly billingPublisher: BillingEventPublisher,
  ) {
    super();
  }

  async process(job: Job<TrialDowngradeJobData>): Promise<void> {
    try {
      const now = new Date();
      const expired = await this.subscriptionRepo.findTrialingExpired(now);

      if (expired.length === 0) return;

      await this.subscriptionRepo.downgradeExpiredTrials(now);

      await Promise.all(
        expired.map(async (sub) => {
          const user = await this.userRepo.findByIdDomain(sub.user_id);
          if (!user) return;

          await this.billingPublisher.subscriptionExpired({
            userId: sub.user_id,
            email: user.email,
            plan: sub.plan,
            expiredDate: sub.trial_ends_at
              ? sub.trial_ends_at.toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : undefined,
          });
        }),
      );

      this.logger.info("Downgraded expired subscription trials", {
        jobId: job.id,
        affected: expired.length,
      });
    } catch (error) {
      this.logger.error(
        "Trial downgrade background job failed",
        error instanceof Error ? error : new Error("Unknown error"),
      );
      throw error;
    }
  }
}
