import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { BillingEventPublisher } from "@/infrastructure/events/publishers/billing.publisher";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { SubscriptionStatus } from "@/common";

/**
 * CancelSubscriptionUseCase
 * Cancels an active subscription: disables auto-renewal in Flutterwave and
 * marks the local subscription as canceled.
 */
@Injectable()
export class CancelSubscriptionUseCase {
  private readonly logger = new StructuredLogger(
    CancelSubscriptionUseCase.name,
  );

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly flutterwave: FlutterwaveService,
    private readonly userRepo: UserRepository,
    private readonly billingPublisher: BillingEventPublisher,
  ) {}

  async execute(userId: string): Promise<IApiResponse<{ cancelled: boolean }>> {
    try {
      const subscription = await this.subscriptionRepo.findByUserId(userId);
      if (!subscription) {
        return ResponseBuilder.error(
          createNotFoundError("Subscription", "userId"),
        );
      }

      if (subscription.subscriberId) {
        try {
          await this.flutterwave.cancelSubscription(
            Number(subscription.subscriberId),
          );
        } catch (error) {
          this.logger.warn("Flutterwave cancel failed; continuing locally", {
            userId,
            subscriberId: subscription.subscriberId,
            error,
          });
        }
      }

      await this.subscriptionRepo.updateByUserId(userId, {
        status: SubscriptionStatus.CANCELED,
        cancel_at_period_end: false,
        cancelled_at: new Date(),
      });

      this.logger.info("Subscription cancelled", { userId });

      const user = await this.userRepo.findByIdDomain(userId);
      if (user) {
        await this.billingPublisher.subscriptionCancelled({
          userId,
          email: user.email,
          plan: subscription.plan,
        });
      }

      return ResponseBuilder.success({ cancelled: true });
    } catch (error) {
      this.logger.error("Cancel subscription failed", error);
      return ResponseBuilder.internalError("Failed to cancel subscription");
    }
  }
}
