import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Subscription } from "../entities/subscription.entity";

export interface ResumeSubscriptionData {
  resumed: boolean;
}

/**
 * ResumeSubscriptionUseCase
 * Clears a pending `cancel_at_period_end` so a user who cancelled by mistake
 * keeps their plan for the current period.
 */
@Injectable()
export class ResumeSubscriptionUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async execute(userId: string): Promise<IApiResponse<ResumeSubscriptionData>> {
    try {
      const sub = await this.subscriptionRepo.findByUserId(userId);
      if (!sub || !sub.id || !sub.cancel_at_period_end) {
        return ResponseBuilder.success(
          { resumed: false },
          "No pending cancellation to resume",
        );
      }

      await this.subscriptionRepo.updateFromPersistence(
        sub.id,
        Subscription.create({
          ...sub.snapshot(),
          cancel_at_period_end: false,
          cancelled_at: null,
        }),
      );

      return ResponseBuilder.success({ resumed: true }, "Subscription resumed");
    } catch {
      return ResponseBuilder.internalError("Failed to resume subscription");
    }
  }
}
