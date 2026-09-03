import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface CancelSubscriptionData {
  cancelled: boolean;
}

@Injectable()
export class CancelSubscriptionUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async execute(userId: string): Promise<IApiResponse<CancelSubscriptionData>> {
    try {
      const sub = await this.subscriptionRepo.findActiveByUserId(userId);
      if (!sub || !sub.id) {
        return ResponseBuilder.success(
          { cancelled: false },
          "No active subscription to cancel",
        );
      }

      await this.subscriptionRepo.updateFromPersistence(
        sub.id,
        sub.markCancelled(true),
      );

      return ResponseBuilder.success(
        { cancelled: true },
        "Subscription will cancel at the end of the current period",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to cancel subscription");
    }
  }
}
