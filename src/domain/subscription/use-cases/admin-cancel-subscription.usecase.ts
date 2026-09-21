import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface AdminCancelSubscriptionData {
  cancelled: boolean;
  remoteCancelled: boolean;
}

@Injectable()
export class AdminCancelSubscriptionUseCase {
  private readonly logger = new StructuredLogger(
    AdminCancelSubscriptionUseCase.name,
  );

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly flutterwaveService: FlutterwaveService,
  ) {}

  async execute(
    subscriptionId: string,
  ): Promise<IApiResponse<AdminCancelSubscriptionData>> {
    try {
      const sub = await this.subscriptionRepo.findDomainById(subscriptionId);
      if (!sub || !sub.id) {
        return ResponseBuilder.notFound("Subscription not found");
      }

      if (sub.cancel_at_period_end) {
        return ResponseBuilder.success(
          { cancelled: true, remoteCancelled: false },
          "Subscription already scheduled for cancellation",
        );
      }

      // Best-effort remote cancellation; local state stays authoritative so a
      // provider outage never leaves a user billed for a cancelled plan.
      let remoteCancelled = false;
      if (sub.snapshot().flw_subscription_id) {
        remoteCancelled =
          await this.flutterwaveService.cancelRemoteSubscription(
            sub.snapshot().flw_subscription_id,
          );
        if (!remoteCancelled) {
          this.logger.error("Remote Flutterwave cancel failed", null, {
            subscriptionId: sub.id,
          });
        }
      }

      await this.subscriptionRepo.updateFromPersistence(
        sub.id,
        sub.markCancelled(true),
      );

      return ResponseBuilder.success(
        { cancelled: true, remoteCancelled },
        "Subscription will cancel at the end of the current period",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to cancel subscription");
    }
  }
}
