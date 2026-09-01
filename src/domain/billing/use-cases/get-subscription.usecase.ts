import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { SubscriptionData } from "../interface/subscription.interface";
import { PlanPolicy } from "../plan-policy";

/**
 * GetSubscriptionUseCase
 * Returns the current subscription (and effective plan) for the authenticated user.
 */
@Injectable()
export class GetSubscriptionUseCase {
  private readonly logger = new StructuredLogger(GetSubscriptionUseCase.name);

  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async execute(userId: string): Promise<
    IApiResponse<{
      subscription: SubscriptionData | null;
      effectivePlan: string;
      limits: Record<string, any>;
    }>
  > {
    try {
      const subscription = await this.subscriptionRepo.findByUserId(userId);
      if (!subscription) {
        const free = PlanPolicy.limitsFor(null);
        return ResponseBuilder.success({
          subscription: null,
          effectivePlan: "free",
          limits: {
            maxActiveJobs: free.maxActiveJobs,
            maxRecruiterSeats: free.maxRecruiterSeats,
            allowsBoost: free.allowsBoost,
            allowsJobAlertDistribution: free.allowsJobAlertDistribution,
            pricePerMonthNgn: free.pricePerMonthNgn,
          },
        });
      }

      const limits = PlanPolicy.limitsFor(subscription);

      return ResponseBuilder.success({
        subscription: subscription.toJSON(),
        effectivePlan: PlanPolicy.effectivePlan(subscription),
        limits: {
          maxActiveJobs: limits.maxActiveJobs,
          maxRecruiterSeats: limits.maxRecruiterSeats,
          allowsBoost: limits.allowsBoost,
          allowsJobAlertDistribution: limits.allowsJobAlertDistribution,
          pricePerMonthNgn: limits.pricePerMonthNgn,
        },
      });
    } catch (error) {
      this.logger.error("Get subscription failed", error);
      return ResponseBuilder.internalError("Failed to get subscription");
    }
  }
}
