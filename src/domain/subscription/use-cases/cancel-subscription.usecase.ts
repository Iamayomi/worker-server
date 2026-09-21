import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface CancelSubscriptionData {
  cancelled: boolean;
  remoteCancelled: boolean;
}

@Injectable()
export class CancelSubscriptionUseCase {
  private readonly logger = new StructuredLogger(
    CancelSubscriptionUseCase.name,
  );

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly flutterwaveService: FlutterwaveService,
  ) {}

  async execute(userId: string): Promise<IApiResponse<CancelSubscriptionData>> {
    try {
      const sub = await this.subscriptionRepo.findActiveByUserId(userId);
      if (!sub || !sub.id) {
        return ResponseBuilder.success(
          { cancelled: false, remoteCancelled: false },
          "No active subscription to cancel",
        );
      }

      // Best-effort remote cancellation; local state is authoritative so the
      // user is never stuck on a paid plan because of a provider outage.
      const remoteCancelled =
        await this.flutterwaveService.cancelRemoteSubscription(
          sub.snapshot().flw_subscription_id,
        );
      if (!remoteCancelled && sub.snapshot().flw_subscription_id) {
        this.logger.error("Remote Flutterwave cancel failed", null, {
          userId,
          subscriptionId: sub.id,
        });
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
