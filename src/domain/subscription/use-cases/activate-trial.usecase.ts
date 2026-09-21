import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { BillingEventPublisher } from "@/infrastructure/events/publishers/billing.publisher";
import { Subscription as DomainSubscription } from "../entities/subscription.entity";
import { PlanType, SubscriptionStatus, BillingInterval } from "@/common";
import { TRIAL_DURATION_DAYS } from "../policies/subscription.policy";

/**
 * ActivateTrialUseCase
 * Grants the 14-day Pro trial to a newly registered client (idempotent).
 */
@Injectable()
export class ActivateTrialUseCase {
  private readonly logger = new StructuredLogger(ActivateTrialUseCase.name);

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly userRepo: UserRepository,
    private readonly billingPublisher: BillingEventPublisher,
  ) {}

  async execute(userId: string): Promise<DomainSubscription> {
    try {
      const existing = await this.subscriptionRepo.findByUserId(userId);
      if (existing) {
        return existing;
      }

      const now = new Date();
      const trialEndsAt = new Date(
        now.getTime() + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000,
      );

      const subscription = DomainSubscription.create({
        user_id: userId,
        plan: PlanType.PRO,
        status: SubscriptionStatus.TRIALING,
        interval: BillingInterval.MONTHLY,
        amount: 0,
        currency: "NGN",
        cancel_at_period_end: false,
        trial_ends_at: trialEndsAt,
      });

      const saved = await this.subscriptionRepo.create(
        this.subscriptionRepo.toPersistence(subscription),
      );

      const trial = this.subscriptionRepo.toDomain(saved);

      this.logger.info("Pro trial activated", { userId, trialEndsAt });

      const user = await this.userRepo.findByIdDomain(userId);
      if (user) {
        await this.billingPublisher.trialStarted({
          userId,
          email: user.email,
          plan: PlanType.PRO,
          trialEndDate: trialEndsAt.toISOString(),
        });
      }

      return trial;
    } catch (error) {
      this.logger.error("Failed to activate trial", error);
      throw new Error("Failed to activate trial");
    }
  }
}
