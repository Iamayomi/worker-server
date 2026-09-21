import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Subscription } from "../entities/subscription.entity";

export interface AdminResumeSubscriptionData {
  resumed: boolean;
}

@Injectable()
export class AdminResumeSubscriptionUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async execute(
    subscriptionId: string,
  ): Promise<IApiResponse<AdminResumeSubscriptionData>> {
    try {
      const sub = await this.subscriptionRepo.findDomainById(subscriptionId);
      if (!sub || !sub.id) {
        return ResponseBuilder.notFound("Subscription not found");
      }

      if (!sub.cancel_at_period_end) {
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
